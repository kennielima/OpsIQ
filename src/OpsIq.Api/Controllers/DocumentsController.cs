using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OpsIq.Infrastructure.Data;
using OpsIq.Core.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using OpsIq.Core.Storage;
namespace OpsIq.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DocumentsController : ControllerBase
{
    private const long MaxFileSize = 10 * 1024 * 1024;

    private readonly AppDbContext _context;
    private readonly UserManager<AppUser> _userManager;
    private readonly IFileStorage _storage;

    public DocumentsController(AppDbContext context, UserManager<AppUser> userManager, IFileStorage storage)
    {
        _context = context;
        _userManager = userManager;
        _storage = storage;
    }
    [HttpPost]
    [Authorize(Roles = "TenantAdmin")]
    public async Task<ActionResult<Document>> Upload(IFormFile file, [FromForm] DocumentVisibility visibility)
    {
        var tenantId = User.FindFirst("TenantId")?.Value;
        if (string.IsNullOrEmpty(tenantId)) return BadRequest("No tenant");
        if (file == null || file.Length == 0) return BadRequest("No file");
        if (file.Length > MaxFileSize) return BadRequest("File too large (max 10MB)");

        var allowedExtensions = new[] { ".pdf", ".md", ".txt" };
        var extension = Path.GetExtension(file.FileName)?.ToLowerInvariant();
        if (!allowedExtensions.Contains(extension)) return BadRequest("Unsupported file type");

        var documentId = Guid.NewGuid();
        var key = $"{documentId}{Path.GetExtension(file.FileName)}";

        // var path = Path.Combine("uploads", $"{documentId}{Path.GetExtension(file.FileName)}");
        // Directory.CreateDirectory("uploads");
        // using var stream = System.IO.File.Create(path);
        using var stream = file.OpenReadStream();
        await _storage.SaveAsync(stream, key, default);
        // await file.CopyToAsync(stream);

        var doc = new Document
        {
            Id = documentId,
            TenantId = Guid.Parse(tenantId),
            FileName = file.FileName,
            StoragePath = key,
            Status = DocumentStatus.Processing,
            UploadedAt = DateTime.UtcNow,
            ContentType = file.ContentType,
            Visibility = visibility
        };
        _context.Documents.Add(doc);
        await _context.SaveChangesAsync();
        return Ok(doc);
    }

    [HttpPatch("{id}")]
    [Authorize(Roles = "TenantAdmin")]
    public async Task<ActionResult> UpdateDocument(Guid id, [FromForm] DocumentVisibility visibility)
    {
        var tenantId = User.FindFirst("TenantId")?.Value;
        if (string.IsNullOrEmpty(tenantId)) return BadRequest("No tenant");
        var document = await _context.Documents.FirstOrDefaultAsync(d => d.Id == id && Guid.Parse(tenantId) == d.TenantId && !d.IsDeleted);
        if (document == null) return BadRequest("No document");
        document.Visibility = visibility;
        await _context.SaveChangesAsync();
        return Ok(document);
    }

    [HttpGet]
    [Authorize]
    public async Task<ActionResult<List<Document>>> ListDocuments()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return BadRequest("No user found.");
        var documents = await _context.Documents.ToListAsync();
        return Ok(documents);
    }

    [HttpGet]
    [Route("{id}")]
    [Authorize]
    public async Task<ActionResult<Document>> GetDocument(Guid id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return BadRequest("No user found.");
        var document = await _context.Documents.Where(d => d.Id == id).FirstOrDefaultAsync();
        if (document == null) return NotFound("Document not found.");
        return Ok(document);
    }

    [HttpDelete]
    [Route("{id}")]
    [Authorize(Roles = "TenantAdmin")]
    public async Task<IActionResult> DeleteDocument(Guid id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return BadRequest("No user found.");
        var document = await _context.Documents.Where(d => d.Id == id && !d.IsDeleted).FirstOrDefaultAsync();
        if (document == null) return NotFound("Document not found.");
        document.IsDeleted = true;
        await _context.SaveChangesAsync();
        return NoContent();
    }
}