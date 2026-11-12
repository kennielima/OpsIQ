using Microsoft.Extensions.Logging;
using OpsIq.Core.Completions;
using OpsIq.Core.Entities;

namespace OpsIq.Core.Retrieval;

public class RagService
{
    private readonly ICompletionClient _completion;
    private readonly IVectorSearchStore _vectorSearch;
    private readonly ILogger<RagService> _logger;

    public RagService(ICompletionClient completion, IVectorSearchStore vectorSearch, ILogger<RagService> logger)
    {
        _completion = completion;
        _vectorSearch = vectorSearch;
        _logger = logger;
    }
    public async Task<(string answer, ScoredChunk[] chunks)> AnswerQuestionAsync(string question, Guid tenantId, bool publicOnly)
    {
        var chunks = await _vectorSearch.VectorSearch(question, tenantId, publicOnly);
        _logger.LogInformation("Chunk scores: {Scores}", string.Join(", ", chunks.Select(c => $"{c.Score:F4}")));
        if (chunks.Length == 0 || chunks[0].Score > 0.70f)
            return ("I don't have information on that in the documents.", []);

        var validChunks = chunks.Where(c => c.Score <= 0.70f).ToArray();
        var chunkText = string.Join("\n---\n", validChunks.Select(c => c.Chunk.Content));

        var prompt = $"""
        You are customer support representative and assistant, use their language. Use ONLY the chunks below to answer.
        Here are the chunks: {chunkText}
        Question: {question}
        Answer using only the chunks.
        """;
        // If the chunks don't contain the answer, say 'I don't have information on that.
        var answer = await _completion.CompleteAsync(prompt);
        return (answer, validChunks.ToArray());
    }

    public async Task<string> RewriteQuestionAsync(string historyText, string question)
    {
        var rewritePrompt = $"""
        Given this conversation history:
        {historyText}

        Rewrite this follow-up as a standalone question: {question}.
        Return only the rewritten question, nothing else.
        """;
        var rewrittenQuestion = await _completion.CompleteAsync(rewritePrompt);
        return rewrittenQuestion;
    }

}