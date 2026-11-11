using System.Text;
using System.Text.RegularExpressions;
using OpsIq.Core.Chunking;

namespace OpsIq.Infrastructure.Chunking;

public class ParagraphChunker : IChunker
{
    private const int MaxChunkSize = 1000;
    private const int MinChunkSize = 100;
    private const double MinAlphanumericRatio = 0.4;

    public IReadOnlyList<string> Chunk(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];

        var paragraphs = text.Split(["\n\n", "\r\n\r\n"], StringSplitOptions.RemoveEmptyEntries);
        var chunks = new List<string>();
        var current = new StringBuilder();

        foreach (var para in paragraphs)
        {
            var trimmed = para.Trim();
            if (string.IsNullOrWhiteSpace(trimmed)) continue;

            if (trimmed.Length > MaxChunkSize)
            {
                if (current.Length > 0)
                {
                    AddIfUseful(chunks, current.ToString().Trim());
                    current.Clear();
                }
                foreach (var sentence in SplitSentences(trimmed))
                {
                    if (current.Length + sentence.Length > MaxChunkSize && current.Length > 0)
                    {
                        AddIfUseful(chunks, current.ToString().Trim());
                        current.Clear();
                    }
                    current.Append(sentence).Append(' ');
                }
            }
            else
            {
                if (current.Length + trimmed.Length > MaxChunkSize && current.Length > 0)
                {
                    AddIfUseful(chunks, current.ToString().Trim());
                    current.Clear();
                }
                current.Append(trimmed).Append("\n\n");
            }
        }

        if (current.Length > 0)
            AddIfUseful(chunks, current.ToString().Trim());

        return chunks;
    }

    private static void AddIfUseful(List<string> chunks, string chunk)
    {
        if (chunk.Length < MinChunkSize) return;
        var alphanumeric = chunk.Count(char.IsLetterOrDigit);
        if ((double)alphanumeric / chunk.Length >= MinAlphanumericRatio)
            chunks.Add(chunk);
    }

    private static IEnumerable<string> SplitSentences(string text) =>
        Regex.Split(text, @"(?<=[.!?])\s+").Where(s => !string.IsNullOrWhiteSpace(s));
}
