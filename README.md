# Open in Temp Notebook

A personal Cursor/VSCode extension that lets you right-click any flat data file
(in the Explorer sidebar or on an editor tab) and open it instantly in a
temporary Jupyter notebook stored in `/tmp`.

The notebook is discarded automatically when the OS cleans `/tmp` — no manual
cleanup needed.

## Supported file types

| Extension | Loader |
|---|---|
| `.csv` | `pd.read_csv()` |
| `.tsv` | `pd.read_csv(sep='\t')` |
| `.json` | `pd.read_json()` |
| `.jsonl` / `.ndjson` | `pd.read_json(lines=True)` |
| `.parquet` | `pd.read_parquet()` |
| `.xlsx` / `.xls` | `pd.read_excel()` |
| `.txt` / `.log` | `Path.read_text()` |

Any other extension will prompt "not recognised, open anyway?" before proceeding.

## Installation on a new machine

**Prerequisites:** Node.js, `vsce` (`npm install -g @vscode/vsce`), and the
Jupyter extension installed in Cursor/VSCode.

```bash
git clone https://github.com/<your-username>/open-in-tmp-notebook.git
cd open-in-tmp-notebook
npm install
npm run compile
vsce package --no-dependencies

# Cursor
cursor --install-extension open-in-tmp-notebook-0.0.1.vsix

# VSCode
code --install-extension open-in-tmp-notebook-0.0.1.vsix
```

Then reload the window (`Ctrl+Shift+P` → *Developer: Reload Window*).

## Development

```bash
npm run compile      # one-off build
npm run watch        # rebuild on save
```

To release a new version: bump `version` in `package.json`, recompile,
repackage, and reinstall.
