using System;
using System.Drawing;
using System.IO;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Windows.Forms;

// Positions are relative to the monitor's usable area. Its origin can move
// when a display is rearranged or the taskbar changes sides.
[DataContract]
internal sealed class WindowPlacement
{
    [DataMember(IsRequired=true)] internal string Monitor;
    [DataMember(IsRequired=true)] internal int Left;
    [DataMember(IsRequired=true)] internal int Top;
    [DataMember(IsRequired=true)] internal int Width;
    [DataMember(IsRequired=true)] internal int Height;
    [DataMember(IsRequired=true)] internal bool Maximized;

    internal static Rectangle Fit(Rectangle area, Rectangle relative, Size minimum)
    {
        int w = Math.Min(area.Width, Math.Max(minimum.Width, relative.Width));
        int h = Math.Min(area.Height, Math.Max(minimum.Height, relative.Height));
        int x = Math.Max(0, Math.Min(area.Width-w, relative.X));
        int y = Math.Max(0, Math.Min(area.Height-h, relative.Y));
        return new Rectangle(area.Left+x, area.Top+y, w, h);
    }

    static WindowPlacement Read(string path)
    {
        try {
            if (!File.Exists(path)) return null;
            using (var file = File.OpenRead(path)) {
                if (file.Length > 4096) return null;
                var json = new DataContractJsonSerializer(typeof(WindowPlacement));
                var p = (WindowPlacement)json.ReadObject(file);
                if (p == null || String.IsNullOrEmpty(p.Monitor) || p.Width <= 0 || p.Height <= 0) return null;
                return p;
            }
        } catch (Exception ex) {
            // Invalid preferences must never prevent access to the user's batches.
            System.Diagnostics.Debug.WriteLine(ex);
            return null;
        }
    }

    void Save(string path)
    {
        try {
            string tmp = path + ".tmp";
            using (var file = File.Create(tmp)) {
                new DataContractJsonSerializer(typeof(WindowPlacement)).WriteObject(file,this);
            }
            if (File.Exists(path)) File.Replace(tmp,path,null);
            else File.Move(tmp,path);
        } catch (Exception ex) {
            // The preferences folder may be read-only. Still allow the app to close.
            System.Diagnostics.Debug.WriteLine(ex);
        }
    }

    internal static void Attach(Form form, string folder)
    {
        string path = Path.Combine(folder,"window.json");
        var saved = Read(path);
        Screen target = saved == null ? null : Array.Find(Screen.AllScreens,
            screen => String.Equals(screen.DeviceName,saved.Monitor,StringComparison.OrdinalIgnoreCase));
        Rectangle area = (target ?? Screen.PrimaryScreen).WorkingArea;
        form.StartPosition = FormStartPosition.Manual;
        form.MinimumSize = new Size(Math.Min(420,area.Width),Math.Min(500,area.Height));
        Rectangle normal;
        if (saved == null) {
            // Don't create the form handle until its initial bounds are known.
            using (Graphics graphics = Graphics.FromHwnd(IntPtr.Zero)) {
                float scale = graphics.DpiX / 96f;
                form.ClientSize = new Size((int)(1240*scale),(int)(840*scale));
            }
            normal = new Rectangle(0,0,Math.Min(area.Width-40,form.Width),Math.Min(area.Height-40,form.Height));
        } else {
            normal = new Rectangle(saved.Left,saved.Top,saved.Width,saved.Height);
        }
        if (target == null) {
            normal.X = (area.Width-normal.Width)/2;
            normal.Y = (area.Height-normal.Height)/2;
        }
        form.Bounds = Fit(area,normal,form.MinimumSize);
        if (saved != null && saved.Maximized) form.WindowState = FormWindowState.Maximized;

        // Keep the last visible placement in memory so closing from the taskbar
        // while minimised never saves Windows' off-screen minimised position.
        var last = new WindowPlacement();
        EventHandler capture = delegate {
            if (!form.Visible || form.WindowState == FormWindowState.Minimized) return;
            bool maximized = form.WindowState == FormWindowState.Maximized;
            Rectangle bounds = maximized ? form.RestoreBounds : form.Bounds;
            if (bounds.Width <= 0 || bounds.Height <= 0) return;
            Screen current = Screen.FromHandle(form.Handle);
            // A maximised window can move to another monitor independently
            // of its normal bounds. Reopen on the monitor the user actually saw.
            Rectangle source = maximized ? Screen.FromRectangle(bounds).WorkingArea : current.WorkingArea;
            last.Monitor = current.DeviceName;
            last.Left = bounds.Left-source.Left;
            last.Top = bounds.Top-source.Top;
            last.Width = bounds.Width;
            last.Height = bounds.Height;
            last.Maximized = maximized;
        };
        form.Shown += capture;
        form.Move += capture;
        form.Resize += capture;
        form.FormClosed += delegate { if (last.Monitor != null) last.Save(path); };
    }
}
