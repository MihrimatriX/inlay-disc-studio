using System.Security.Cryptography;
using FluentAssertions;
using Inlay.Burn;
using Inlay.Core;
using Xunit;

namespace Inlay.Burn.Tests;

/// <summary>Real IMAPI2 burns onto the virtual DVD writers of scripts/virtual-burner.ps1 (tgt, "VIRTUAL-CDROM"). They
/// run only with INLAY_VIRTUAL_BURNER=1 and touch only drives with that name, never a physical recorder.</summary>
public sealed class VirtualRecorderTests : IDisposable
{
    readonly string _dir = Directory.CreateTempSubdirectory("inlay-virtual-").FullName;
    public void Dispose() { try { Directory.Delete(_dir, recursive: true); } catch (IOException) { } }
    static CancellationToken Ct => TestContext.Current.CancellationToken;

    static List<Recorder> Blank() => Recorders.List().Where(r => r.Name.Contains("VIRTUAL-CDROM", StringComparison.Ordinal) && r.Disc is { Blank: true, Writable: true }).ToList();

    DiscImagePlan Plan(int megabytes)
    {
        var film = Path.Combine(_dir, $"film-{megabytes}.bin");
        File.WriteAllBytes(film, RandomNumberGenerator.GetBytes(megabytes * 1024 * 1024 + 123));
        var text = Path.Combine(_dir, "oku.txt");
        File.WriteAllText(text, "merhaba");
        return new DiscImagePlan("INLAY_SANAL", DiscMedia.Dvd5, [new("Film/Kuzey Rüzgârı.bin", film), new(".disc/oku.txt", text)], [".disc"]);
    }

    /// <summary>One test, in the order a person does it: burn and check, refuse the used disc, copy it to a second
    /// blank, then cancel a third burn half way. Each step needs the disc the one before it left.</summary>
    [Fact]
    public async Task Burn_check_refuse_copy_and_cancel()
    {
        Assert.SkipUnless(Environment.GetEnvironmentVariable("INLAY_VIRTUAL_BURNER") == "1", "needs scripts/virtual-burner.ps1; set INLAY_VIRTUAL_BURNER=1");
        var log = TestContext.Current.TestOutputHelper!;
        using var trace = new TraceTo(log.WriteLine);
        System.Diagnostics.Trace.Listeners.Add(trace);
        foreach (var r in Recorders.List()) log.WriteLine(r.ToString());
        Describe(Recorders.List().First(r => r.Name.Contains("VIRTUAL-CDROM", StringComparison.Ordinal)).Id, log.WriteLine);
        var drives = Blank();
        drives.Should().HaveCount(3);
        drives.Should().OnlyContain(d => d.Disc!.Type == MediaType.DvdPlusR);

        // Burn, read back with SHA-256.
        var plan = Plan(60);
        var stages = new List<BurnStage>();
        var report = await Burner.Burn(plan, new BurnOptions(drives[0].Id, 0, () => true),
            new SyncProgress(p => { if (stages.LastOrDefault((BurnStage)(-1)) != p.Stage) { stages.Add(p.Stage); log.WriteLine(p.ToString()); } }), Ct);
        report!.Ok.Should().BeTrue($"mismatched: {string.Join(", ", report.Mismatched)}; missing: {string.Join(", ", report.Missing)}");
        report.Files.Should().Be(2);
        stages.Should().ContainInOrder(BurnStage.Hashing, BurnStage.Writing, BurnStage.Verifying, BurnStage.Done);

        // The used disc is refused.
        Load(drives[0]);
        var again = async () => await Burner.Burn(plan, new BurnOptions(drives[0].Id), ct: Ct);
        var refused = (await again.Should().ThrowAsync<BurnException>()).Which;
        log.WriteLine($"second burn: {refused.Error} {refused.Message}");
        refused.Error.Should().BeOneOf(BurnError.NotBlank, BurnError.Unsupported);

        // "Disk kopyala": read the disc, write the image to another blank, compare sector by sector.
        var root = drives[0].Letter + "\\";
        var copy = Path.Combine(_dir, "copy.iso");
        await RawVolume.ReadImage(root, copy, ct: Ct);
        (await Burner.BurnIso(copy, new BurnOptions(drives[1].Id, 0, () => true), ct: Ct)).Should().BeTrue();
        Load(drives[1]);
        Hash(Path.Combine(drives[1].Letter + "\\", "Film", "Kuzey Rüzgârı.bin")).Should().Be(Hash(plan.Files[0].SourcePath));

        // Cancelling stops the write and gives the drive back.
        using var stop = new CancellationTokenSource();
        var cancelled = async () => await Burner.Burn(Plan(700), new BurnOptions(drives[2].Id),
            new SyncProgress(p => { if (p is { Stage: BurnStage.Writing, Value: > 0.05 }) stop.Cancel(); }), stop.Token);
        await cancelled.Should().ThrowAsync<OperationCanceledException>();
        stop.IsCancellationRequested.Should().BeTrue();
        Recorders.List().Should().Contain(r => r.Id == drives[2].Id, "the drive is free again");
    }

    /// <summary>The first trace lines of the burner, which reports there what IMAPI2 would swallow.</summary>
    sealed class TraceTo(Action<string> log) : System.Diagnostics.TraceListener
    {
        int _lines;
        public override void Write(string? message) => WriteLine(message);
        public override void WriteLine(string? message) { if (_lines++ < 5) log(message ?? ""); }
    }

    /// <summary>What IMAPI2 says about the disc, with the errors Recorders.List leaves out.</summary>
    static void Describe(string id, Action<string> log)
    {
        dynamic rec = Activator.CreateInstance(Type.GetTypeFromProgID("IMAPI2.MsftDiscRecorder2", throwOnError: true)!)!;
        rec.InitializeDiscRecorder(id);
        dynamic data = Activator.CreateInstance(Type.GetTypeFromProgID("IMAPI2.MsftDiscFormat2Data", throwOnError: true)!)!;
        data.Recorder = rec;
        foreach (var (name, read) in new (string, Func<object>)[]
                 {
                     ("status", () => data.CurrentMediaStatus), ("total", () => data.TotalSectorsOnMedia), ("free", () => data.FreeSectorsOnMedia),
                     ("next", () => data.NextWritableAddress), ("speeds", () => string.Join(",", (object[])data.SupportedWriteSpeeds)),
                 })
            try { log($"{name}: {read()}"); }
            catch (System.Runtime.InteropServices.COMException e) { log($"{name}: 0x{e.HResult:X8} {e.Message}"); }
    }

    /// <summary>Puts the ejected disc back and waits until Windows reads it.</summary>
    static void Load(Recorder r)
    {
        dynamic rec = Activator.CreateInstance(Type.GetTypeFromProgID("IMAPI2.MsftDiscRecorder2", throwOnError: true)!)!;
        rec.InitializeDiscRecorder(r.Id);
        rec.CloseTray();
        SpinWait.SpinUntil(() => new DriveInfo(r.Letter + "\\").IsReady, 30_000).Should().BeTrue("the disc is back in the drive");
    }

    static string Hash(string path) { using var s = File.OpenRead(path); return Convert.ToHexString(SHA256.HashData(s)); }

    sealed class SyncProgress(Action<BurnProgress> report) : IProgress<BurnProgress> { public void Report(BurnProgress value) => report(value); }
}
