using OpsIq.Core.Storage;

namespace OpsIq.Infrastructure.FileStorage;

public class LocalFileStorage : IFileStorage
{
    private const string BaseDir = "uploads";
    public async Task<string> SaveAsync(Stream content, string key, CancellationToken ct = default)
    {
        Directory.CreateDirectory("uploads");
        var path = Path.Combine(BaseDir, key);
        using var file = File.Create(path);
        await content.CopyToAsync(file, ct);
        return key;
    }
    public Task<Stream> ReadAsync(string key, CancellationToken ct = default)
    {
        var path = Path.Combine(BaseDir, key);
        return Task.FromResult<Stream>(File.OpenRead(path));
    }
}