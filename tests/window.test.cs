using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;

internal static class WindowTest
{
    [DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    static string folder, path;

    static void Require(bool ok, string name)
    {
        if (!ok) throw new Exception(name + (File.Exists(path) ? " " + File.ReadAllText(path) : ""));
        Console.WriteLine("Passed: " + name);
    }

    static Form Open()
    {
        var f = new Form { ShowInTaskbar=false, Opacity=0, Text="Placement test" };
        WindowPlacement.Attach(f,folder);
        f.Show();
        Application.DoEvents();
        return f;
    }

    static void Close(Form f)
    {
        Application.DoEvents();
        f.Close();
        Application.DoEvents();
        f.Dispose();
    }

    [STAThread]
    static int Main()
    {
        try {
            SetProcessDPIAware();
            Application.EnableVisualStyles();
            folder = Directory.CreateDirectory(Path.Combine(".test-output","Placement-"+Guid.NewGuid().ToString("N"))).FullName;
            path = Path.Combine(folder,"window.json");
            var minimum = new Size(420,500);
            var left = new Rectangle(-1920,-300,1920,1040);
            var offset = new Rectangle(80,100,820,650);
            Require(WindowPlacement.Fit(left,offset,minimum)==new Rectangle(-1840,-200,820,650),"negative display origin");
            var moved = new Rectangle(2560,40,1200,900);
            Require(WindowPlacement.Fit(moved,offset,minimum)==new Rectangle(2640,140,820,650),"monitor moved and taskbar shifted");
            Require(WindowPlacement.Fit(moved,new Rectangle(Int32.MaxValue,2000,2000,1300),minimum)==moved,"smaller working area");
            Require(WindowPlacement.Fit(moved,new Rectangle(-32000,-32000,2,10),minimum)==new Rectangle(2560,40,420,500),"minimised coordinates repaired");
            var main = Screen.PrimaryScreen.WorkingArea;
            var window = Open();
            Require(main.Contains(window.Bounds),"first launch fully on screen");
            Close(window);
            Require(File.Exists(path),"wrote window.json");

            Console.WriteLine("Connected displays: "+Screen.AllScreens.Length);
            foreach (Screen screen in Screen.AllScreens) {
                var area = screen.WorkingArea;
                var normal = new Rectangle(area.Left+35,area.Top+43,Math.Min(810,area.Width-70),Math.Min(615,area.Height-80));
                window = Open();
                window.WindowState = FormWindowState.Normal;
                window.Bounds = normal;
                Application.DoEvents();
                normal=window.Bounds;
                Close(window);
                window = Open();
                Require(window.Bounds==normal && window.WindowState==FormWindowState.Normal,"position and size on "+screen.DeviceName);
                window.WindowState=FormWindowState.Maximized;
                Close(window);
                window = Open();
                Require(window.WindowState==FormWindowState.Maximized && Screen.FromHandle(window.Handle).DeviceName==screen.DeviceName,"maximised on "+screen.DeviceName);
                window.WindowState=FormWindowState.Minimized;
                Close(window);
                window = Open();
                Require(window.WindowState==FormWindowState.Maximized && Screen.FromHandle(window.Handle).DeviceName==screen.DeviceName,"minimised from maximised");
                window.WindowState=FormWindowState.Normal;
                Application.DoEvents();
                Require(window.Bounds==normal,"restore down returned to "+normal+" actual "+window.Bounds);
                window.WindowState=FormWindowState.Minimized;
                Close(window);
                window = Open();
                Require(window.WindowState==FormWindowState.Normal && window.Bounds==normal,"minimised from normal");
                Close(window);
            }
            File.WriteAllText(path,@"{""Monitor"":""missing"",""Left"":13000,""Top"":-14000,""Width"":800,""Height"":600,""Maximized"":true}");
            window = Open();
            Require(window.WindowState==FormWindowState.Maximized && Screen.FromHandle(window.Handle).Primary,"missing monitor uses primary");
            window.WindowState=FormWindowState.Normal;
            Application.DoEvents();
            Require(main.Contains(window.Bounds),"missing monitor restore down stays visible");
            Close(window);
            File.WriteAllText(path,"{broken");
            window = Open();
            Require(main.Contains(window.Bounds) && window.WindowState==FormWindowState.Normal,"corrupt window file ignored");
            Close(window);
            return 0;
        } catch (Exception ex) {
            Console.Error.WriteLine(ex);
            return 1;
        }
    }
}
