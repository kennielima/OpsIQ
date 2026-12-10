using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OpsIq.Core.Entities;
using OpsIq.Core.Retrieval;
using OpsIq.Infrastructure.Data;

namespace OpsIq.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ConversationsController : ControllerBase
{
    private readonly AppDbContext _context;

    public ConversationsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult> ListAsync()
    {
        var tenantId = User.FindFirst("TenantId")?.Value;
        if (string.IsNullOrEmpty(tenantId)) return Unauthorized();
        var tenantGuid = Guid.Parse(tenantId);
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var conversations = await _context.Conversations
            .Where(c => c.TenantId == tenantGuid && c.UserId == Guid.Parse(userId))
            .OrderByDescending(c => c.StartedAt)
            .ToListAsync();

        var convIds = conversations.Select(c => c.Id).ToList();

        var allMessages = await _context.Messages
            .Where(m => convIds.Contains(m.ConversationId))
            .OrderBy(m => m.CreatedAt)
            .ToListAsync();

        var assistantMsgIds = allMessages
            .Where(m => m.Role == MessageRole.Assistant)
            .Select(m => m.Id)
            .ToList();

        var citationCounts = await _context.Citations
            .Where(c => assistantMsgIds.Contains(c.MessageId))
            .GroupBy(c => c.MessageId)
            .Select(g => new { MessageId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.MessageId, x => x.Count);

        var results = conversations.Select(conv =>
        {
            var convMessages = allMessages.Where(m => m.ConversationId == conv.Id).ToList();
            var latestUserMsg = convMessages.LastOrDefault(m => m.Role == MessageRole.User);
            var assistantMsgs = convMessages.Where(m => m.Role == MessageRole.Assistant).ToList();
            var totalCitations = assistantMsgs.Sum(m => citationCounts.TryGetValue(m.Id, out var n) ? n : 0);
            var anyAnswerFound = assistantMsgs.Any(m =>
                RagService.IsAnswerFound(m.Content, citationCounts.TryGetValue(m.Id, out var n) ? n : 0));

            return new
            {
                id = conv.Id,
                question = latestUserMsg?.Content ?? "",
                answerFound = anyAnswerFound,
                citationCount = totalCitations,
                createdAt = conv.StartedAt,
            };
        });

        return Ok(results);
    }

    [HttpGet("customers")]
    [Authorize(Roles = "TenantAdmin")]
    public async Task<ActionResult> WidgetHistoryLog()
    {
        var tenantId = User.FindFirst("TenantId")?.Value;
        if (string.IsNullOrEmpty(tenantId)) return Unauthorized();
        var tenantGuid = Guid.Parse(tenantId);

        var widgetConversations = await _context.Conversations
            .Where(c => c.TenantId == tenantGuid && c.UserId == null)
            .OrderByDescending(c => c.StartedAt)
            .ToListAsync();

        var convIds = widgetConversations.Select(c => c.Id).ToList();

        var allMessages = await _context.Messages
            .Where(m => convIds.Contains(m.ConversationId))
            .OrderBy(m => m.CreatedAt)
            .ToListAsync();

        var assistantMsgIds = allMessages
            .Where(m => m.Role == MessageRole.Assistant)
            .Select(m => m.Id)
            .ToList();

        var citationCounts = await _context.Citations
            .Where(c => assistantMsgIds.Contains(c.MessageId))
            .GroupBy(c => c.MessageId)
            .Select(g => new { MessageId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.MessageId, x => x.Count);

        var results = widgetConversations.Select(conv =>
        {
            var convMessages = allMessages.Where(m => m.ConversationId == conv.Id).ToList();
            var latestUserMsg = convMessages.LastOrDefault(m => m.Role == MessageRole.User);
            var assistantMsgs = convMessages.Where(m => m.Role == MessageRole.Assistant).ToList();
            var totalCitations = assistantMsgs.Sum(m => citationCounts.TryGetValue(m.Id, out var n) ? n : 0);
            var anyAnswerFound = assistantMsgs.Any(m =>
                RagService.IsAnswerFound(m.Content, citationCounts.TryGetValue(m.Id, out var n) ? n : 0));

            return new
            {
                id = conv.Id,
                question = latestUserMsg?.Content ?? "",
                answerFound = anyAnswerFound,
                citationCount = totalCitations,
                createdAt = conv.StartedAt,
            };
        });

        return Ok(results);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult> GetAsync(Guid id)
    {
        var tenantId = User.FindFirst("TenantId")?.Value;
        if (string.IsNullOrEmpty(tenantId)) return Unauthorized();
        var tenantGuid = Guid.Parse(tenantId);
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var isAdmin = User.IsInRole("TenantAdmin");
        var conv = await _context.Conversations
            .FirstOrDefaultAsync(c => c.Id == id && c.TenantId == tenantGuid &&
                (c.UserId == Guid.Parse(userId) || (isAdmin && c.UserId == null)));
        if (conv == null) return NotFound();

        var messages = await _context.Messages
            .Where(m => m.ConversationId == id)
            .OrderBy(m => m.CreatedAt)
            .ToListAsync();

        var assistantMsgIds = messages
            .Where(m => m.Role == MessageRole.Assistant)
            .Select(m => m.Id)
            .ToList();

        var allCitations = await _context.Citations
            .Where(c => assistantMsgIds.Contains(c.MessageId))
            .OrderBy(c => c.Rank)
            .ToListAsync();

        var chunkIds = allCitations.Select(c => c.ChunkId).Distinct().ToList();
        var chunks = await _context.Chunks
            .IgnoreQueryFilters()
            .Where(ch => chunkIds.Contains(ch.Id))
            .ToListAsync();

        var docIds = chunks.Select(ch => ch.DocumentId).Distinct().ToList();
        var docs = await _context.Documents
            .IgnoreQueryFilters()
            .Where(d => docIds.Contains(d.Id))
            .ToListAsync();

        var userMessages = messages.Where(m => m.Role == MessageRole.User).ToList();
        var assistantMessages = messages.Where(m => m.Role == MessageRole.Assistant).ToList();

        var turns = userMessages.Select((userMsg, i) =>
        {
            var assistantMsg = assistantMessages.ElementAtOrDefault(i);
            var citations = assistantMsg == null ? [] : allCitations
                .Where(c => c.MessageId == assistantMsg.Id)
                .Select(cit =>
                {
                    var chunk = chunks.FirstOrDefault(ch => ch.Id == cit.ChunkId);
                    var doc = chunk != null ? docs.FirstOrDefault(d => d.Id == chunk.DocumentId) : null;
                    return new
                    {
                        rank = cit.Rank,
                        chunkId = cit.ChunkId,
                        documentId = doc?.Id,
                        documentTitle = doc?.FileName,
                        content = chunk?.Content ?? "",
                        score = cit.Score,
                        visibility = doc?.Visibility.ToString(),
                        uploadedAt = doc?.UploadedAt,
                    };
                }).ToList();

            return new
            {
                question = userMsg.Content,
                answer = assistantMsg?.Content ?? "",
                answerFound = RagService.IsAnswerFound(assistantMsg?.Content, citations.Count),
                citationCount = citations.Count,
                createdAt = userMsg.CreatedAt,
                citations,
            };
        }).ToList();

        return Ok(new
        {
            id = conv.Id,
            createdAt = conv.StartedAt,
            turns,
        });
    }
}
