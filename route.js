export const runtime = 'edge';

export async function POST(request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const asanaToken = process.env.ASANA_TOKEN;

  if (!apiKey) {
    return Response.json({ error: 'API key not configured' }, { status: 500 });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'mcp-client-2025-04-04'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are a task prioritization assistant for Matt Johnson at Bots 2 Convert.
Fetch his assigned incomplete tasks from Asana project "B2C - PRODUCT IMPROVEMENTS" (GID: 1213424058720021) for Matt Johnson (GID: 1154528497283080).
Return ONLY a valid JSON array with no markdown, no preamble, no explanation — just the raw JSON array.
Pick the top 3 most important tasks ordered by priority (soonest due date first, then strategic importance).
Each item must have exactly these fields:
{
  "id": "task_gid_string",
  "name": "TASK NAME",
  "due_on": "YYYY-MM-DD or null",
  "notes": "brief one-line summary",
  "subtasks": ["subtask 1", "subtask 2"]
}
Pull subtasks from the task notes if they contain numbered or bulleted items. Otherwise return an empty array for subtasks.`,
        mcp_servers: [
          {
            type: 'url',
            url: 'https://mcp.asana.com/v2/mcp',
            name: 'asana',
            ...(asanaToken ? { authorization_token: asanaToken } : {})
          }
        ],
        messages: [{
          role: 'user',
          content: 'Fetch my top 3 priority tasks from Asana and return as JSON array.'
        }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return Response.json({ error: data.error?.message || 'Anthropic API error' }, { status: 500 });
    }

    // Extract JSON array from response
    const textBlocks = data.content
      ?.filter(b => b.type === 'text')
      .map(b => b.text)
      .join('');

    const match = textBlocks?.match(/\[[\s\S]*\]/);
    if (!match) {
      return Response.json({ error: 'No tasks found in response' }, { status: 500 });
    }

    const tasks = JSON.parse(match[0]);
    return Response.json({ tasks });

  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
