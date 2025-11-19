import * as vscode from 'vscode';
import { SidebarProvider } from './SidebarProvider';
import { PreviewProvider } from './PreviewProvider';

let currentSession: {
  id: string;
  isActive: boolean;
  liveShareUrl?: string;
} | null = null;

export function activate(context: vscode.ExtensionContext) {
  console.log('Vibe Coder extension is now active!');

  // Create sidebar provider
  const sidebarProvider = new SidebarProvider(context.extensionUri);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('vibe-coder.sidebarView', sidebarProvider)
  );

  // Create preview provider
  const previewProvider = new PreviewProvider(context.extensionUri);

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('vibe-coder.openPreview', async (code?: string) => {
      await previewProvider.show(code);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('vibe-coder.startLiveShare', async () => {
      await startExpertSession(sidebarProvider);
    })
  );

  // Watch for file changes (for AI Observer)
  const fileWatcher = vscode.workspace.onDidSaveTextDocument(async (document) => {
    if (!currentSession?.isActive) {
      return;
    }

    // Check if this is a guest edit (not the current user)
    const vsls = await getVSLSApi();
    if (!vsls) {
      return;
    }

    // Only process if someone else is editing
    if (vsls.session.role === vscode.workspace.getConfiguration('vsliveshare').get('role')) {
      return;
    }

    // Get file content and summarize
    const content = document.getText();
    const summary = await summarizeCodeChange(document.fileName, content);

    // Send to sidebar
    sidebarProvider.sendMessage({
      type: 'codeUpdate',
      summary: summary,
      filePath: document.fileName,
    });
  });

  context.subscriptions.push(fileWatcher);
}

async function startExpertSession(sidebarProvider: SidebarProvider) {
  try {
    // Start Live Share session
    const vsls = await getVSLSApi();
    if (!vsls) {
      vscode.window.showErrorMessage('Live Share extension not found. Please install it first.');
      return;
    }

    // Share session
    const session = await vsls.share();
    if (!session) {
      vscode.window.showErrorMessage('Failed to start Live Share session.');
      return;
    }

    const liveShareUrl = session.toString();

    // Create session ID
    const sessionId = `session-${Date.now()}`;

    currentSession = {
      id: sessionId,
      isActive: true,
      liveShareUrl: liveShareUrl,
    };

    // Notify sidebar
    sidebarProvider.sendMessage({
      type: 'sessionStarted',
      sessionId: sessionId,
      liveShareUrl: liveShareUrl,
    });

    vscode.window.showInformationMessage('Expert session started! Share the link with your expert.');
  } catch (error) {
    console.error('Error starting expert session:', error);
    vscode.window.showErrorMessage('Failed to start expert session. Make sure Live Share is installed.');
  }
}

async function getVSLSApi() {
  try {
    const vslsExtension = vscode.extensions.getExtension('ms-vsliveshare.vsliveshare');
    if (!vslsExtension) {
      return null;
    }

    if (!vslsExtension.isActive) {
      await vslsExtension.activate();
    }

    return vslsExtension.exports;
  } catch (error) {
    console.error('Error getting VSLS API:', error);
    return null;
  }
}

async function summarizeCodeChange(filePath: string, newCode: string): Promise<string> {
  // This would call your Next.js API endpoint to get AI summary
  // For now, return a placeholder
  const fileName = filePath.split('/').pop() || 'file';
  return `Updated code in ${fileName}`;
}

export function deactivate() {
  currentSession = null;
}
