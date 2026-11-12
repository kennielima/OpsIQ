using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using OpsIq.Core.Retrieval;
using OpsIq.Models;
using OpsIq.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using OpsIq.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace OpsIq.Controllers;

[ApiController]
[Route("api/[controller]")]
public class QueryController : ControllerBase
{
    private readonly RagService _ragService;
    private readonly AppDbContext _context;
    private readonly UserManager<AppUser> _userManager;

    public QueryController(RagService ragService, AppDbContext context, UserManager<AppUser> userManager)
    {
        _ragService = ragService;
        _context = context;
        _userManager = userManager;
    }

    [HttpPost]
    [Route("ask")]
    [Authorize]
    public async Task<ActionResult> QueryAsync([FromBody] RequestDto request)
    {
        var tenantId = User.FindFirst("TenantId")?.Value;
        var userId = _userManager.GetUserId(User);
        if (string.IsNullOrEmpty(tenantId)) return Unauthorized("No tenant");

        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized("User not found");
        var sessionId = user.SecurityStamp;
        var rewrittenQuestion = request.Question;

        Conversation? conversation = null;
        if (request.ConversationId.HasValue)
            conversation = await _context.Conversations.FirstOrDefaultAsync(c => c.Id == request.ConversationId && c.UserId == Guid.Parse(userId!));
        // var conversation = await _context.Conversations.FirstOrDefaultAsync(c => c.Id == request.ConversationId && c.UserId == Guid.Parse(userId!));

        if (conversation == null)
            conversation = await _context.Conversations.FirstOrDefaultAsync(c => c.SessionId == sessionId && c.TenantId == Guid.Parse(tenantId));

        if (conversation != null)
        {
            var history = await _context.Messages
                  .Where(m => m.ConversationId == conversation.Id)
                  .OrderByDescending(m => m.CreatedAt)
                  .Take(4)
                  .OrderBy(m => m.CreatedAt)
                  .ToListAsync();

            if (history.Count > 0)
            {
                var historyText = string.Join("\n", history.Select(m => $"{m.Role}: {m.Content}"));
                rewrittenQuestion = await _ragService.RewriteQuestionAsync(historyText, rewrittenQuestion);
            }
        }

        var ragResult = await _ragService.AnswerQuestionAsync(rewrittenQuestion, Guid.Parse(tenantId), false);

        if (conversation == null)
        {
            conversation = new Conversation
            {
                Id = Guid.NewGuid(),
                TenantId = Guid.Parse(tenantId),
                UserId = Guid.Parse(userId!),
                StartedAt = DateTime.UtcNow,
                SessionId = sessionId,
            };
            _context.Conversations.Add(conversation);
        }

        var question = new Message
        {
            Id = Guid.NewGuid(),
            TenantId = Guid.Parse(tenantId),
            ConversationId = conversation.Id,
            Role = MessageRole.User,
            Content = request.Question,
            CreatedAt = DateTime.UtcNow
        };
        _context.Messages.Add(question);

        var answer = new Message
        {
            Id = Guid.NewGuid(),
            TenantId = Guid.Parse(tenantId),
            ConversationId = conversation.Id,
            Role = MessageRole.Assistant,
            Content = ragResult.answer,
            CreatedAt = DateTime.UtcNow
        };
        _context.Messages.Add(answer);

        var chunks = ragResult.chunks;
        for (int i = 0; i < chunks.Length; i++)
        {
            var citation = new Citation
            {
                Id = Guid.NewGuid(),
                TenantId = Guid.Parse(tenantId),
                MessageId = answer.Id,
                ChunkId = chunks[i].Chunk.Id,
                Rank = i,
                Score = chunks[i].Score
            };
            _context.Citations.Add(citation);
        }

        await _context.SaveChangesAsync();
        return Ok(new
        {
            conversationId = conversation.Id,
            answer = ragResult.answer,
            citations = ragResult.chunks.Select((c, i) => new
            {
                chunkId = c.Chunk.Id,
                documentId = c.Chunk.DocumentId,
                content = c.Chunk.Content,
                rank = i,
                Score = c.Score,
                documentTitle = _context.Documents.FirstOrDefault(d => d.Id == c.Chunk.DocumentId && !d.IsDeleted)?.FileName
            })
        });
    }
}
