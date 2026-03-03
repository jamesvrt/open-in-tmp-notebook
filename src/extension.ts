import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import * as crypto from "crypto";

const SUPPORTED_EXTENSIONS = new Set([
  ".csv",
  ".tsv",
  ".json",
  ".jsonl",
  ".ndjson",
  ".parquet",
  ".xlsx",
  ".xls",
  ".txt",
  ".log",
]);

function buildNotebookContent(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const escaped = filePath.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

  const loaderCell = buildLoaderCell(ext, escaped);
  const exploreCell = buildExploreCell();

  return JSON.stringify(
    {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {
        kernelspec: {
          display_name: "Python 3",
          language: "python",
          name: "python3",
        },
        language_info: { name: "python", version: "3.x" },
      },
      cells: [loaderCell, exploreCell],
    },
    null,
    2
  );
}

function buildLoaderCell(
  ext: string,
  escapedPath: string
): Record<string, unknown> {
  const source = buildLoaderSource(ext, escapedPath);
  return {
    cell_type: "code",
    execution_count: null,
    metadata: {},
    outputs: [],
    source,
  };
}

function buildLoaderSource(ext: string, escapedPath: string): string[] {
  if (ext === ".parquet") {
    return [
      "import pandas as pd\n",
      "\n",
      `df = pd.read_parquet('${escapedPath}')\n`,
      "df.head()",
    ];
  }
  if (ext === ".json") {
    return [
      "import pandas as pd\n",
      "\n",
      `df = pd.read_json('${escapedPath}')\n`,
      "df.head()",
    ];
  }
  if (ext === ".jsonl" || ext === ".ndjson") {
    return [
      "import pandas as pd\n",
      "\n",
      `df = pd.read_json('${escapedPath}', lines=True)\n`,
      "df.head()",
    ];
  }
  if (ext === ".xlsx" || ext === ".xls") {
    return [
      "import pandas as pd\n",
      "\n",
      `df = pd.read_excel('${escapedPath}')\n`,
      "df.head()",
    ];
  }
  if (ext === ".tsv") {
    return [
      "import pandas as pd\n",
      "\n",
      `df = pd.read_csv('${escapedPath}', sep='\\t')\n`,
      "df.head()",
    ];
  }
  if (ext === ".csv") {
    return [
      "import pandas as pd\n",
      "\n",
      `df = pd.read_csv('${escapedPath}')\n`,
      "df.head()",
    ];
  }
  return [
    "from pathlib import Path\n",
    "\n",
    `content = Path('${escapedPath}').read_text()\n`,
    "print(content[:2000])",
  ];
}

function buildExploreCell(): Record<string, unknown> {
  return {
    cell_type: "code",
    execution_count: null,
    metadata: {},
    outputs: [],
    source: [
      "# Quick exploration\n",
      "df.info()\n",
      "df.describe()",
    ],
  };
}

function createTmpNotebookPath(filePath: string): string {
  const base = path.basename(filePath, path.extname(filePath));
  const hash = crypto.createHash("sha1").update(filePath).digest("hex").slice(0, 6);
  return path.join(os.tmpdir(), `${base}_${hash}.ipynb`);
}

function resolveFilePath(uri: vscode.Uri | undefined): string | undefined {
  if (uri?.fsPath) {
    return uri.fsPath;
  }
  const activeTab = vscode.window.tabGroups.activeTabGroup.activeTab;
  if (activeTab?.input instanceof vscode.TabInputText) {
    return activeTab.input.uri.fsPath;
  }
  return vscode.window.activeTextEditor?.document.uri.fsPath;
}

export function activate(context: vscode.ExtensionContext): void {
  const disposable = vscode.commands.registerCommand(
    "openInTmpNotebook.open",
    async (uri: vscode.Uri) => {
      const filePath = resolveFilePath(uri);

      if (!filePath) {
        vscode.window.showErrorMessage("No file selected.");
        return;
      }

      const ext = path.extname(filePath).toLowerCase();

      if (!SUPPORTED_EXTENSIONS.has(ext)) {
        const proceed = await vscode.window.showWarningMessage(
          `'.${ext}' is not a recognised data file. Open anyway?`,
          "Yes",
          "No"
        );
        if (proceed !== "Yes") {
          return;
        }
      }

      const notebookPath = createTmpNotebookPath(filePath);
      const notebookContent = buildNotebookContent(filePath);

      fs.writeFileSync(notebookPath, notebookContent, "utf8");

      const notebookUri = vscode.Uri.file(notebookPath);
      await vscode.commands.executeCommand(
        "vscode.openWith",
        notebookUri,
        "jupyter-notebook"
      );
    }
  );

  context.subscriptions.push(disposable);
}

export function deactivate(): void {}
