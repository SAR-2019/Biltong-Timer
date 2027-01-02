using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Text;
using System.Windows.Forms;

// Deadlines come from the same calculation as the green tick. They are UTC
// milliseconds, so the next Windows timer tick also catches up after sleep.
internal sealed class HookAlerts : IDisposable
{
    [DataContract]
    sealed class Schedule
    {
        [DataMember(IsRequired=true)] public bool enabled;
        [DataMember(IsRequired=true)] public bool reset;
        [DataMember(IsRequired=true)] public Hook[] hooks;
    }
    [DataContract]
    sealed class Hook
    {
        [DataMember(IsRequired=true)] public string batch;
        [DataMember(IsRequired=true)] public string name;
        [DataMember(IsRequired=true)] public string hook;
        [DataMember(IsRequired=true)] public long due; // zero means already green
        public string Key { get { return batch + "/" + hook; } }
    }

    readonly Timer timer = new Timer { Interval=2000 };
    readonly HashSet<string> green = new HashSet<string>();
    readonly Action<string,string> send;
    readonly DataContractJsonSerializer serializer = new DataContractJsonSerializer(typeof(Schedule));
    Hook[] pending = new Hook[0];
    bool enabled;

    internal HookAlerts(Action<string,string> sendNotification)
    {
        send=sendNotification;
        timer.Tick += delegate { Check(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()); };
    }

    internal bool Update(string json)
    {
        timer.Stop();
        Schedule plan;
        using (var stream=new MemoryStream(Encoding.UTF8.GetBytes(json)))
            plan=(Schedule)serializer.ReadObject(stream);
        // Opening the app, restoring a backup and turning alerts on are silent.
        // A hook that returns to orange can trigger a new alert next time.
        var alreadyGreen=plan.hooks.Where(h=>h.due==0).Select(h=>h.Key);
        if (!enabled || plan.reset) {
            green.Clear();
            green.UnionWith(alreadyGreen);
        } else green.IntersectWith(alreadyGreen);
        enabled=plan.enabled;
        pending=plan.hooks.Where(h=>!green.Contains(h.Key)).ToArray();
        timer.Enabled=enabled && pending.Length>0;
        return enabled;
    }

    internal void Check(long now)
    {
        if (!enabled) return;
        var due=pending.Where(h=>h.due<=now).ToArray();
        if (due.Length==0) return;
        pending=pending.Where(h=>h.due>now).ToArray();
        timer.Enabled=pending.Length>0;
        foreach (var h in due) green.Add(h.Key);
        string title=due.Length==1 ? "Biltong Timer · Hook "+due[0].hook+" turned green" :
            "Biltong Timer · "+due.Length+" hooks turned green";
        var groups=due.GroupBy(h=>h.batch).Select(group=>
            group.First().name.Replace('\r',' ').Replace('\n',' ').Replace('\0',' ') +
            (due.Length==1 ? "" : " · "+String.Join(", ",group.Select(h=>h.hook))));
        string details=String.Join("\n",groups);
        if (details.Length>172) details=details.Substring(0,166).TrimEnd()+"…";
        send(title,details+"\nWeight reached. Check the 72-hour warning in the app. Safety unverified.");
    }

    public void Dispose() { timer.Dispose(); }
}
