using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Configuration;
using OpsIq.Core.Storage;

namespace OpsIq.Infrastructure.FileStorage;

public class S3FileStorage : IFileStorage
{
    private readonly IAmazonS3 _s3;
    private readonly string _bucket;

    public S3FileStorage(IAmazonS3 s3, IConfiguration config)
    {
        _s3 = s3;
        _bucket = config["Storage:BucketName"]!;
    }

    public async Task<string> SaveAsync(Stream content, string key, CancellationToken ct =
default)
    {
        await _s3.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _bucket,
            Key = key,
            InputStream = content,
        }, ct);
        return key;
    }

    public async Task<Stream> ReadAsync(string key, CancellationToken ct = default)
    {
        var response = await _s3.GetObjectAsync(_bucket, key, ct);
        return response.ResponseStream;
    }
}