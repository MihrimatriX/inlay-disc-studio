using Xunit;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;

namespace Inlay.Burn.Tests;

[ComImport, Guid("2735413C-7F64-5B0F-8F00-5D77AFBE261E"), InterfaceType(ComInterfaceType.InterfaceIsDual)]
public interface IDualEvents
{
    [DispId(0x200)] void Update([MarshalAs(UnmanagedType.IDispatch)] object sender, [MarshalAs(UnmanagedType.IDispatch)] object progress);
}

[ComImport, Guid("2735413C-7F64-5B0F-8F00-5D77AFBE261E"), InterfaceType(ComInterfaceType.InterfaceIsIDispatch)]
public interface IDispatchEvents
{
    [DispId(0x200)] void Update([MarshalAs(UnmanagedType.IDispatch)] object sender, [MarshalAs(UnmanagedType.IDispatch)] object progress);
}

public abstract class Sink : ICustomQueryInterface
{
    public readonly ConcurrentQueue<string> Seen = new();
    public int Calls;
    public CustomQueryInterfaceResult GetInterface(ref Guid iid, out IntPtr ppv)
    {
        ppv = 0;
        Seen.Enqueue($"QI {iid} thread {Environment.CurrentManagedThreadId}");
        return CustomQueryInterfaceResult.NotHandled;
    }
    public void Update(object sender, object progress)
    {
        if (Interlocked.Increment(ref Calls) > 3) return;
        try { Seen.Enqueue($"Update thread {Environment.CurrentManagedThreadId} action {((dynamic)progress).CurrentAction} last {((dynamic)progress).LastWrittenLba}"); }
        catch (Exception e) { Seen.Enqueue(e.ToString()); }
    }
}

[ComVisible(true), ClassInterface(ClassInterfaceType.None)] public sealed class PublicDual : Sink, IDualEvents;
[ComVisible(true), ClassInterface(ClassInterfaceType.None)] public sealed class PublicDispatch : Sink, IDispatchEvents;

public class ProbeTests
{
    [ComVisible(true), ClassInterface(ClassInterfaceType.None)] sealed class PrivateDual : Sink, IDualEvents;

    [DllImport("shlwapi.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
    static extern void SHCreateStreamOnFileEx(string file, int mode, int attributes, bool create, IStream? template, out IStream stream);

    [Fact]
    public void Which_sink_is_called()
    {
        Assert.SkipUnless(Environment.GetEnvironmentVariable("INLAY_VIRTUAL_BURNER") == "1", "needs scripts/virtual-burner.ps1");
        var log = TestContext.Current.TestOutputHelper!;
        var small = Image(60); var large = Image(400);
        var drives = Recorders.List().Where(r => r.Name.Contains("VIRTUAL-CDROM", StringComparison.Ordinal)).ToList();
        var variants = new (string Name, Func<Sink> Sink, ApartmentState State, string File, bool Lock)[]
        {
            ("private dual STA", () => new PrivateDual(), ApartmentState.STA, small, true),
            ("public dual STA", () => new PublicDual(), ApartmentState.STA, small, true),
            ("public dispatch STA", () => new PublicDispatch(), ApartmentState.STA, small, true),
            ("public dual MTA", () => new PublicDual(), ApartmentState.MTA, small, true),
            ("public dual STA 400 MB", () => new PublicDual(), ApartmentState.STA, large, true),
            ("public dual STA unlocked", () => new PublicDual(), ApartmentState.STA, small, false),
        };
        foreach (var (v, drive) in variants.Zip(drives))
        {
            var sink = v.Sink();
            string result = "";
            var t = new Thread(() => { try { result = Write(drive.Id, v.File, sink, v.Lock); } catch (Exception e) { result = e.ToString(); } });
            t.SetApartmentState(v.State);
            t.Start();
            t.Join();
            log.WriteLine($"## {v.Name}: {sink.Calls} calls; writer thread {t.ManagedThreadId}; {result}");
            foreach (var s in sink.Seen.Take(25)) log.WriteLine("   " + s);
        }
    }

    static string Image(int megabytes)
    {
        var path = Path.Combine(Path.GetTempPath(), $"probe{megabytes}.img");
        using var f = File.Create(path);
        var block = new byte[1 << 20];
        new Random(1).NextBytes(block);
        for (var i = 0; i < megabytes; i++) f.Write(block);
        return path;
    }

    static string Write(string id, string file, Sink sink, bool exclusive)
    {
        dynamic rec = Activator.CreateInstance(Type.GetTypeFromProgID("IMAPI2.MsftDiscRecorder2", true)!)!;
        rec.InitializeDiscRecorder(id);
        dynamic data = Activator.CreateInstance(Type.GetTypeFromProgID("IMAPI2.MsftDiscFormat2Data", true)!)!;
        data.Recorder = rec;
        data.ClientName = "Probe";
        data.ForceMediaToBeClosed = true;
        if (exclusive) rec.AcquireExclusiveAccess(true, "Probe");
        SHCreateStreamOnFileEx(file, 0x20, 0, false, null, out var image);
        var iid = typeof(IDualEvents).GUID;
        ((IConnectionPointContainer)data).FindConnectionPoint(ref iid, out var point);
        point!.Advise(sink, out var cookie);
        sink.Seen.Enqueue("-- write");
        var w = Stopwatch.StartNew();
        try { data.Write(image); }
        finally
        {
            sink.Seen.Enqueue("-- written");
            point.Unadvise(cookie);
            if (exclusive) rec.ReleaseExclusiveAccess();
            Marshal.FinalReleaseComObject(image);
        }
        return $"cookie {cookie}, {w.ElapsedMilliseconds} ms";
    }
}
