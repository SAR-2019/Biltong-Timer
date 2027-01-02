using System;
using System.IO;
using System.Drawing;
using System.Text;
using System.Diagnostics;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Biltong Timer")]
[assembly: AssemblyProduct("Biltong Timer")]
[assembly: AssemblyVersion("1.11.0.0")]

internal static class Program
{
    [DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    internal static byte[] Resource(string name)
    {
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using (MemoryStream data = new MemoryStream()) {
            stream.CopyTo(data);
            return data.ToArray();
        }
    }

    static Assembly Resolve(object sender, ResolveEventArgs ev)
    {
        string name = new AssemblyName(ev.Name).Name;
        if (name == "Microsoft.Web.WebView2.Core" || name == "Microsoft.Web.WebView2.WinForms")
            return Assembly.Load(Resource(name + ".dll"));
        return null;
    }

    [STAThread]
    static int Main(string[] args)
    {
        AppDomain.CurrentDomain.AssemblyResolve += Resolve;
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool test = args.Length == 1 && args[0] == "--self-test";
        bool owns;
        using (Mutex mutex = new Mutex(true, @"Local\BiltongTimer_1" + (test ? "_Test" : ""), out owns)) {
            if (!owns) {
                if (!test) MessageBox.Show("Biltong Timer is already open.", "Biltong Timer");
                return 2;
            }
            try {
                string folder = test ? Path.Combine(Path.GetTempPath(), "BiltongTest-" + Guid.NewGuid().ToString("N"))
                    : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Biltong Timer");
                Directory.CreateDirectory(folder);
                return Run(folder,test);
            } catch (Exception ex) {
                if (!test) MessageBox.Show(ex.Message, "Biltong Timer", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
        }
    }

    static int Run(string folder, bool test)
    {
        using (MainWindow window = new MainWindow(folder,test)) {
            Application.Run(window);
            return window.Result;
        }
    }
}

internal sealed class MainWindow : Form
{
    readonly WebView2 web = new WebView2();
    readonly NotifyIcon tray = new NotifyIcon();
    readonly HookAlerts alerts;
    readonly string root, dataPath;
    readonly bool testing;
    readonly UTF8Encoding utf8 = new UTF8Encoding(false);
    public int Result;
    int testStep;
    bool opening;
    int testAlerts;
    string lastTestAlert;

    internal MainWindow(string folder, bool test)
    {
        root = folder;
        dataPath = Path.Combine(root, "batches.json");
        testing = test;
        Result = testing ? 3 : 0;
        if (testing) { ShowInTaskbar = false; Opacity = 0; }
        Text = "Biltong Timer";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        alerts = new HookAlerts((title,message)=>Notify(title,message,false));
        tray.Icon = Icon;
        tray.Text = Text;
        tray.BalloonTipClicked += RestoreWindow;
        tray.MouseClick += delegate(object s, MouseEventArgs e) {
            if (e.Button==MouseButtons.Left) RestoreWindow(s,e);
        };
        FormClosed += delegate { alerts.Dispose(); tray.Dispose(); };
        BackColor = Color.FromArgb(246,246,241);
        WindowPlacement.Attach(this,root);
        web.DefaultBackgroundColor = Color.White;
        web.Dock = DockStyle.Fill;
        Controls.Add(web);
        Shown += Start;
    }

    [DllImport("user32.dll")]
    static extern bool ShowWindow(IntPtr handle, int command);

    void RestoreWindow(object sender, EventArgs args)
    {
        if (WindowState==FormWindowState.Minimized) ShowWindow(Handle,9); // SW_RESTORE
        Activate();
    }

    void Notify(string title,string message,bool sample)
    {
        if (testing) {
            testAlerts++;
            lastTestAlert=title+"\n"+message;
            return;
        }
        try {
            tray.Visible=true;
            tray.ShowBalloonTip(10000,title,message,ToolTipIcon.Info);
            web.CoreWebView2.PostWebMessageAsString(sample?"alert-test-sent":"alerts-fired");
        } catch (Exception) {
            web.CoreWebView2.PostWebMessageAsString("alert-error");
        }
    }

    async void Start(object sender, EventArgs args)
    {
        try {
            string loader = Path.Combine(root, "WebView2Loader.dll");
            File.WriteAllBytes(loader, Program.Resource("WebView2Loader.dll"));
            CoreWebView2Environment.SetLoaderDllFolderPath(root);
            var env = await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"Browser"));
            await web.EnsureCoreWebView2Async(env);
            var core = web.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsPasswordAutosaveEnabled = false;
            core.Settings.IsGeneralAutofillEnabled = false;
            web.AllowExternalDrop = false;
            core.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs e) {
                // Only Display() may replace the in-memory page. Block reloads of stale data.
                e.Cancel = !opening;
                opening = false;
            };
            core.NewWindowRequested += OpenReference;
            core.WebMessageReceived += Message;
            if (testing) core.NavigationCompleted += Check;
            Display();
        } catch (Exception ex) {
            Result = 1;
            if (!testing && !IsDisposed)
                MessageBox.Show("Could not open the app. Check Microsoft Edge WebView2 Runtime and your local data folder.\n\n" + ex.Message, Text);
            Close();
        }
    }

    void Display()
    {
        // Load the data over the WebView message channel so the HTML stays the same
        // size as the weigh-in history grows.
        string page = utf8.GetString(Program.Resource("app.html"));
        opening = true;
        web.NavigateToString(page.Replace("@@BRIDGE@@","const desktopData = true;"));
    }

    void OpenReference(object sender, CoreWebView2NewWindowRequestedEventArgs e)
    {
        e.Handled = true;
        Uri url;
        if (!e.IsUserInitiated || !Uri.TryCreate(e.Uri,UriKind.Absolute,out url) || url.Scheme != "https") return;
        switch (url.Host) {
            case "amic.org.au": case "pmc.ncbi.nlm.nih.gov": case "doi.org":
            case "www.foodstandards.gov.au": case "ask.fsis.usda.gov": case "nchfp.uga.edu":
                try { Process.Start(new ProcessStartInfo(url.AbsoluteUri) { UseShellExecute=true }); }
                catch (Exception ex) { MessageBox.Show(ex.Message,Text); }
                break;
        }
    }

    void Message(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source != "about:blank") return;
        string msg = e.TryGetWebMessageAsString();
        if (msg == "load") {
            try {
                web.CoreWebView2.PostWebMessageAsString(File.Exists(dataPath)
                    ? "data:"+File.ReadAllText(dataPath,utf8) : "empty");
            } catch { web.CoreWebView2.PostWebMessageAsString("data:"); }
        } else if (msg.StartsWith("alerts:")) {
            try {
                bool enabled=alerts.Update(msg.Substring("alerts:".Length));
                if (!testing) tray.Visible=enabled;
            } catch (Exception) {
                web.CoreWebView2.PostWebMessageAsString("alert-error");
            }
        } else if (msg=="alert-test") {
            Notify("Biltong Timer · Test","Windows notifications are working. You'll see a message here when a hook turns green.",true);
        } else if (msg.StartsWith("save:")) {
            string[] parts = msg.Split(new char[]{':'},3);
            string tmp = dataPath + ".tmp";
            try {
                File.WriteAllText(tmp,parts[2],utf8);
                if (File.Exists(dataPath)) File.Replace(tmp,dataPath,dataPath+".bak");
                else File.Move(tmp,dataPath);
                web.CoreWebView2.PostWebMessageAsString("saved:"+parts[1]);
            } catch {
                web.CoreWebView2.PostWebMessageAsString("error:"+parts[1]);
            }
        } else if (msg == "open-folder" && !testing) {
            try { Process.Start(new ProcessStartInfo(root) { UseShellExecute=true }); }
            catch { web.CoreWebView2.PostWebMessageAsString("folder-error"); }
        } else if (msg.StartsWith("export:")) {
            BeginInvoke((Action)(() => Export(msg.Substring(7))));
        } else if (msg == "report-pdf" || msg.StartsWith("report-csv:")) {
            BeginInvoke((Action)(() => ExportReport(msg)));
        }
    }

    System.Threading.Tasks.Task<bool> SavePdf(string path)
    {
        var settings=web.CoreWebView2.Environment.CreatePrintSettings();
        settings.MediaSize=CoreWebView2PrintMediaSize.Custom;
        settings.PageWidth=210.0/25.4;
        settings.PageHeight=297.0/25.4;
        settings.ShouldPrintBackgrounds=true;
        return web.CoreWebView2.PrintToPdfAsync(path,settings);
    }

    async void ExportReport(string message)
    {
        bool pdf=message == "report-pdf";
        string ext=pdf ? "pdf" : "csv";
        using (var picker=new SaveFileDialog()) {
            picker.Filter=pdf ? "PDF batch record|*.pdf" : "CSV batch record|*.csv";
            picker.FileName="Biltong batch " + DateTime.Now.ToString("yyyy-MM-dd HHmmss") + "." + ext;
            if (picker.ShowDialog(this) != DialogResult.OK) return;
            try {
                if (pdf) {
                    if (!await SavePdf(picker.FileName))
                        throw new IOException("Unable to print the record.");
                } else {
                    File.WriteAllText(picker.FileName,message.Substring("report-csv:".Length),new UTF8Encoding(true));
                }
                if (!IsDisposed) web.CoreWebView2.PostWebMessageAsString("report-saved");
            } catch {
                if (!IsDisposed) web.CoreWebView2.PostWebMessageAsString("report-error");
            }
        }
    }

    void Export(string json)
    {
        using (var picker = new SaveFileDialog()) {
            picker.Filter = "JSON backup|*.json";
            picker.FileName = "Biltong Timer " + DateTime.Today.ToString("yyyy-MM-dd") + ".json";
            if (picker.ShowDialog(this) != DialogResult.OK) return;
            try {
                File.WriteAllText(picker.FileName,json,utf8);
                web.CoreWebView2.PostWebMessageAsString("exported");
            } catch {
                web.CoreWebView2.PostWebMessageAsString("export-error");
            }
        }
    }

    // --self-test always uses a fresh temporary profile, never real batches.
    async void Check(object sender, CoreWebView2NavigationCompletedEventArgs args)
    {
        try {
            if (!args.IsSuccess) throw new Exception("Navigation failed: " + args.WebErrorStatus);
            if (testStep++ == 0) {
                await WaitForPage();
                var test = await web.ExecuteScriptAsync(
                    "(()=>{try{if(document.querySelectorAll('.hook').length!==15)return document.body.innerText;"+
                    "const el=s=>document.querySelector(s);"+
                    "if(!el('#cabinetInfo').innerText.includes('25')||el('#weigh [name=waterActivity]'))return 'Initial settings';"+
                    "el('[data-do=options]').click();"+
                    "if(!el('#hookAlertsEnabled').checked)return 'Default hook alerts';"+
                    "el('#testHookAlert').click();el('#hookAlertsEnabled').click();"+
                    "if(!el('#testHookAlert').disabled)return 'Test should be disabled';"+
                    "if(!el('#temperatureEnabled').checked||el('#humidityEnabled').checked||el('#meterEnabled').checked||el('#hookWeight').value!=='11')return 'Initial options';"+
                    "el('#humidityEnabled').click();el('#humidityPct').value='52';el('#temperatureC').value='24.5';"+
                    "el('#meterEnabled').click();el('#layoutForm [type=submit]').click();"+
                    "el('nav [data-page=recipe]').click();el('#raw').value='2000';el('#raw').dispatchEvent(new Event('input'));"+
                    "el('[data-do=addIngredient]').click();el('[name=ingredient]').value='Paprika';el('[name=amount]').value='2.5';"+
                    "el('#ingredientForm [type=submit]').click();el('[data-do=saveRecipe]').click();"+
                    "el('[name=recipeName]').value='Test blend';el('#saveRecipeForm [type=submit]').click();el('nav [data-page=dryer]').click();"+
                    "document.querySelector('#order').value='spaced'; document.querySelector('#order').dispatchEvent(new Event('change'));"+
                    "document.querySelector('[data-do=hook]').click();"+
                    "for(let i=0;i<9;i++){document.querySelector('#grams').value='211';"+
                    "if(el('#weigh [name=temperatureC],#weigh [name=humidityPct]'))return 'Per-hook fields';"+
                    "if(i===0)el('#weigh [name=waterActivity]').value='0.941';el('#submit').click()}"+
                    "el('[data-do=options]').click();el('#hookWeight').value='13.5';el('#layoutForm [type=submit]').click();"+
                    "el('[data-hook=A1]').click();el('[data-do=finishHook]').click();el('[name=finalWeight]').value='133.5';"+
                    "el('#removal [name=waterActivity]').value='0.853';el('#removal [name=earlyRemoval]').click();el('#removal [type=submit]').click();"+
                    "return document.querySelectorAll('.hook.drying').length===8 && !!el('.hook.removed') || document.body.innerText}catch(e){return e.stack}})()");
                if (test != "true") throw new Exception("Test returned " + test);
                for (int i=0;i<50;i++) {
                    await System.Threading.Tasks.Task.Delay(100);
                    if (await web.ExecuteScriptAsync("document.querySelector('#saved').textContent") == "\"Saved locally\"") break;
                }
                if (!File.Exists(dataPath)) throw new Exception("No saved file. " + await web.ExecuteScriptAsync("document.body.innerText"));
                if (testAlerts!=1 || !lastTestAlert.Contains("Windows notifications")) throw new Exception("Test notification failed.");
                Display();
            } else {
                await WaitForPage();
                var restored = await web.ExecuteScriptAsync(
                    "document.querySelectorAll('.hook.drying').length===8 && document.querySelectorAll('.hook.empty').length===6"+
                    " && document.querySelector('[data-hook=C5]').innerText.includes('133.5 g')"+
                    " && document.querySelector('.stats').innerText.includes('1,080')"+
                    " && document.querySelector('#cabinetInfo').innerText.includes('24.5')"+
                    " && document.querySelector('#cabinetInfo').innerText.includes('52% RH')"+
                    " && document.querySelector('#weigh [name=waterActivity]').value===''"+
                    " && (()=>{const el=s=>document.querySelector(s);el('[data-do=batchGraph]').click();"+
                    "if(document.querySelectorAll('.graphCurve').length!==9)return false;el('[data-do=close]').click();"+
                    "el('[data-hook=A1]').click();el('[data-do=hookGraph]').click();"+
                    "if(!el('.graphGoal')||el('.graphCurve').querySelectorAll('circle').length!==2)return false;"+
                    "el('[data-do=close]').click();el('[data-do=logs]').click();"+
                    "const log=el('#modal').innerText;"+
                    "if(!el('#historyRows .row').innerText.includes('Starting weight')||!log.includes('80 g lost'))return false;"+
                    "el('#modal [data-compare=previous]').click();el('#modal [data-sort=time]').click();"+
                    "if(!el('#historyRows .row').innerText.includes('Removed')||!el('#historyRows .row').innerText.includes('80 g lost'))return false;"+
                    "el('[data-do=close]').click();el('nav [data-page=recipe]').click();"+
                    "return log.includes('0.941') && log.includes('0.853') && log.includes('Removed')"+
                    " && log.includes('11 g tare') && log.includes('13.5 g tare') && log.includes('120 g meat')"+
                    " && el('.recipeName').innerText==='Test blend' && el('#ingredients').innerText.includes('5 g')"+
                    " && el('[data-do=library]').innerText.includes('(1)')})()");
                Result = restored=="true" ? 0 : 5;
                if (Result==0) {
                    bool printed=await SavePdf(Path.Combine(root,"record.pdf"));
                    if (!printed) Result=6;
                    else await CheckHookAlerts();
                }
                Close();
            }
        } catch (Exception ex) {
            File.AppendAllText(Path.Combine(root,"test.txt"),ex.ToString());
            Result = 4;
            Close();
        }
    }

    async System.Threading.Tasks.Task CheckHookAlerts()
    {
        // Use the real WebView bridge, model and Windows timer. Capture the
        // notification instead of displaying a test batch on the user's desktop.
        var ready=await web.ExecuteScriptAsync(
            "(()=>{const el=s=>document.querySelector(s);el('[data-do=options]').click();"+
            "if(el('#hookAlertsEnabled').checked)return false;el('#hookAlertsEnabled').click();"+
            "el('#layoutForm [type=submit]').click();"+
            "const state=Model.fresh(),b=state.batches[0],t=Date.now()-48*3600000;"+
            "for(const id of ['A1','A3','C2']){Model.load(b,id,1000,t+(id==='A1'?-10000:1200));Model.log(b,id,590)}"+
            "window.sendPlan=reset=>window.chrome.webview.postMessage('alerts:'+JSON.stringify({enabled:true,reset,hooks:Model.hookSchedule(state)}));"+
            "window.sendPlan(true);return true;})()");
        if (ready!="true") throw new Exception("Failed to restore alert preference or build fixture.");
        WindowState=FormWindowState.Minimized;
        for (int i=0;i<60 && testAlerts==1;i++) await System.Threading.Tasks.Task.Delay(100);
        if (WindowState!=FormWindowState.Minimized || testAlerts!=2 ||
            !lastTestAlert.Contains("A3, C2") || lastTestAlert.Contains("A1") ||
            !lastTestAlert.Contains("Safety unverified"))
            throw new Exception("Minimised hook alert failed. " + lastTestAlert);
        await web.ExecuteScriptAsync("window.sendPlan(false)");
        await System.Threading.Tasks.Task.Delay(2300);
        if (testAlerts!=2) throw new Exception("Duplicate hook alert.");
    }

    async System.Threading.Tasks.Task WaitForPage()
    {
        for (int i=0; i<50; i++) {
            if (await web.ExecuteScriptAsync("!!document.querySelector('.hook')") == "true") return;
            await System.Threading.Tasks.Task.Delay(100);
        }
        throw new Exception("The hook map was not initialised.");
    }
}
