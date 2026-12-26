using System.Diagnostics;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using Moss.Core;
using Moss.Windows;
using static System.MathF;

const int tile = 192, count = 8;
string[] slugs = ["snorlax", "moss", "pip", "lark", "inky", "clover", "puck", "waffle",
                  "maple", "ember", "boba", "soot", "skipper", "ayush", "pipkin", "bramble"];
Act[] rows = [Act.Idle, Act.Walk, Act.Run, Act.Pat, Act.Wave, Act.Sleep, Act.Dizzy, Act.Dance];
var pets = Enum.GetValues<Species>();
if (pets.Length != slugs.Length || typeof(PetRenderer).Assembly.GetName().Version != new Version(2, 4, 0, 0))
    throw new InvalidOperationException("Expected the 16-pet Moss 2.4.0 build.");

Directory.CreateDirectory(args[0]);
using var renderer = new PetRenderer();
using var sheet = new Bitmap(tile * count, tile * rows.Length, PixelFormat.Format32bppPArgb);
foreach (bool anime in new[] { true, false })
foreach (var pet in pets.OrderBy(p => p is Species.Cat or Species.BlackCat or Species.Aviator ? 0 : 1))
{
    var options = new Preferences { Pet = pet, Anime = anime, Outline = true, Effects = true, Sound = false };
    using (var g = Graphics.FromImage(sheet))
    {
        g.CompositingMode = CompositingMode.SourceCopy;
        for (int y = 0; y < rows.Length; ++y)
        for (int x = 0; x < count; ++x)
        {
            var frame = renderer.Render(options, Sample(pet, rows[y], x), tile / 220f);
            g.DrawImageUnscaled(frame, x * tile, y * tile);
        }
    }
    sheet.Save("sheet.png", ImageFormat.Png);
    var encode = new ProcessStartInfo("ffmpeg") { UseShellExecute = false, CreateNoWindow = true };
    foreach (var arg in new[] { "-loglevel", "error", "-y", "-threads", "1", "-i", "sheet.png",
        "-filter_threads", "1", "-frames:v", "1", "-c:v", "libwebp", "-threads", "1",
        "-quality", "89", "-compression_level", "5", "-pix_fmt", "yuva420p", "sheet.webp" })
        encode.ArgumentList.Add(arg);
    using var process = Process.Start(encode)!;
    process.WaitForExit();
    if (process.ExitCode != 0) throw new InvalidOperationException("WebP encoding failed.");
    string name = $"{slugs[(int)pet]}-{(anime ? "anime" : "original")}.webp";
    File.Copy("sheet.webp", Path.Combine(args[0], name), true);
    Console.WriteLine($"{name} {new FileInfo("sheet.webp").Length:N0} bytes");
}

static Pose Sample(Species pet, Act action, int frame)
{
    float u = frame / (float)count;
    float phase = Tau * u;
    // Keep breathing, head tilt and tail motion continuous at the wrap.
    float clock = pet == Species.Dog ? phase / 11 : .9f + .58f * Sin(phase);
    if (action is Act.Walk or Act.Run)
    {
        // These smaller rigs already double their stride frequency.
        float stride = pet is Species.Mouse or Species.Hedgehog ? phase / 2 : phase;
        var mode = pet is Species.Rabbit or Species.Bean ? TravelMode.Hop : TravelMode.Ground;
        return new(action, clock, u, 1.05f, stride, action == Act.Run ? 300 : 120, Travel: mode);
    }
    return action switch
    {
        Act.Idle => new(action, clock, u, .32f, Gaze: .23f * Sin(phase),
            Blink: frame == 6 ? .96f : 0, Twitch: frame == 2 ? .75f : 0),
        Act.Pat => new(action, clock, u, .18f, Gaze: .44f * Sin(2 * phase)),
        Act.Wave => new(action, clock, u, .09f),
        Act.Sleep => new(action, clock, .6f, .32f, Blink: 1),
        Act.Dizzy => new(action, clock, u, .12f),
        // The native four-beat dance aliases at eight samples. Loop one full beat.
        Act.Dance => new(action, phase / 5, .25f + u / 4, .16f),
        _ => throw new ArgumentOutOfRangeException(nameof(action))
    };
}
