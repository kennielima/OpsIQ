namespace OpsIq.Core.Storage;

public interface IFileStorage
{
    Task<string> SaveAsync(Stream content, string key, CancellationToken ct = default);
    Task<Stream> ReadAsync(string key, CancellationToken ct = default);
}


// What changes:                                                                             
//   - Document.StoragePath stops being a file path (uploads/abc123.pdf) and becomes a key     
//   (abc123.pdf) — the storage implementation decides where it lives                     
//   - DocumentsController calls IFileStorage.SaveAsync() instead of File.Create()               
//   - DocumentIngestionWorker calls IFileStorage.ReadAsync() instead of File.ReadAllTextAsync() 

//   What you need to build:                                                                     

//   1. IFileStorage interface in OpsIq.Core — two methods: SaveAsync(stream, key) and           
//   ReadAsync(key)                                                                              
//   2. LocalFileStorage in OpsIq.Infrastructure — writes/reads from the uploads/ folder         
//   3. S3FileStorage in OpsIq.Infrastructure — writes/reads from S3 using AWSSDK                
//   4. Program.cs — reads Storage__Provider config and registers the right implementation       

//   The two touch points in existing code are DocumentsController.cs:34-37 (upload) and         
//   DocumentIngestionWorker.cs:62,70 (read during ingestion).                                   
