import * as vscode from 'vscode';

export class SidebarProvider implements vscode.WebviewViewProvider {
  private _view?: vscode.WebviewView;

  constructor(private readonly _extensionUri: vscode.Uri) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    // Handle messages from the webview
    webviewView.webview.onDidReceiveMessage(async (data) => {
      switch (data.type) {
        case 'generateCode': {
          await this.handleGenerateCode(data.code, data.language);
          break;
        }
        case 'preview': {
          await vscode.commands.executeCommand('vibe-coder.openPreview', data.code);
          break;
        }
        case 'requestExpert': {
          await vscode.commands.executeCommand('vibe-coder.startLiveShare');
          break;
        }
        case 'endSession': {
          // End Live Share session
          vscode.window.showInformationMessage('Session ended');
          this.sendMessage({ type: 'sessionEnded' });
          break;
        }
        case 'sendChatMessage': {
          // Handle chat messages (would relay via Supabase in production)
          console.log('Chat message:', data.message);
          break;
        }
      }
    });
  }

  private async handleGenerateCode(code: string, language: string) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showErrorMessage('No active editor found');
      return;
    }

    // Insert code at cursor position
    await editor.edit((editBuilder) => {
      editBuilder.insert(editor.selection.active, code);
    });

    // Auto-save
    await editor.document.save();

    vscode.window.showInformationMessage('Code generated successfully!');
  }

  public sendMessage(message: any) {
    if (this._view) {
      this._view.webview.postMessage(message);
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview) {
    // In production, this would load your Next.js app
    // For development, point to localhost:3001
    // For production build, you'd bundle the Next.js app and serve it here

    // Always use localhost for now - change this when deploying to production
    const webappUrl = 'http://localhost:3001';

    return `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Vibe Coder</title>
        <style>
          body, html {
            margin: 0;
            padding: 0;
            width: 100%;
            height: 100vh;
            overflow: hidden;
          }
          iframe {
            border: none;
            width: 100%;
            height: 100%;
          }
        </style>
    </head>
    <body>
        <iframe id="webapp" src="${webappUrl}"></iframe>
        <script>
          const vscode = acquireVsCodeApi();

          // Forward messages from iframe to extension
          window.addEventListener('message', (event) => {
            if (event.data && event.data.type) {
              vscode.postMessage(event.data);
            }
          });

          // Forward messages from extension to iframe
          window.addEventListener('message', (event) => {
            const message = event.data;
            const iframe = document.getElementById('webapp');
            if (iframe && iframe.contentWindow) {
              iframe.contentWindow.postMessage(message, '*');
            }
          });
        </script>
    </body>
    </html>`;
  }
}
