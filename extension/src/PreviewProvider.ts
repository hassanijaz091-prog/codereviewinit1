import * as vscode from 'vscode';

export class PreviewProvider {
  private _panel?: vscode.WebviewPanel;

  constructor(private readonly _extensionUri: vscode.Uri) {}

  public async show(code?: string) {
    const column = vscode.ViewColumn.Beside;

    if (this._panel) {
      this._panel.reveal(column);
    } else {
      this._panel = vscode.window.createWebviewPanel(
        'vibeCoderPreview',
        'Preview',
        column,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
        }
      );

      this._panel.onDidDispose(() => {
        this._panel = undefined;
      });
    }

    if (code) {
      this._panel.webview.html = this._getHtmlForWebview(code);
    }
  }

  private _getHtmlForWebview(code: string) {
    // Detect if it's HTML or needs wrapping
    const isHtml = code.trim().startsWith('<') || code.includes('<!DOCTYPE');

    const htmlContent = isHtml
      ? code
      : `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Preview</title>
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        padding: 20px;
        max-width: 1200px;
        margin: 0 auto;
      }
    </style>
</head>
<body>
    <pre><code>${this._escapeHtml(code)}</code></pre>
</body>
</html>`;

    return htmlContent;
  }

  private _escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
