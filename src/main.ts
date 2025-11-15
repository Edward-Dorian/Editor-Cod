import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { join } from "@tauri-apps/api/path";

let greetInputEl: HTMLInputElement | null;
let greetMsgEl: HTMLElement | null;
let textboxEl: HTMLTextAreaElement | null;

let fileListEl: HTMLUListElement | null;
let currentFolderPath: string | null = null;
let goBackBtn: HTMLButtonElement | null;
let currentPathEl: HTMLElement | null;

interface FsEntry {
  name: string;
  is_dir: boolean;
}

async function readElem() {
  if (greetMsgEl && greetInputEl && textboxEl) {
    try {
      textboxEl.value = await invoke("read_file", {
        name: greetInputEl.value,
      });
      greetMsgEl.hidden = true;
    } catch (err) {
      greetMsgEl.textContent =
        "Error while opening " + greetInputEl.value + ": " + err;
      greetMsgEl.hidden = false;
    }
  }
}

async function saveElem() {
  if (greetMsgEl && greetInputEl && textboxEl) {
    try {
      await invoke("save_file", {
        name: greetInputEl.value,
        value: textboxEl.value,
      });
      greetMsgEl.hidden = true;
    } catch (err) {
      greetMsgEl.textContent =
        "Error while saving " + greetInputEl.value + ": " + err;
      greetMsgEl.hidden = false;
    }
  }
}

async function pickFileElem() {
  const path = await open();
  if (greetInputEl && path) {
    greetInputEl.value = path;
    readElem();
  }
}

async function pickFolderElem() {
  const path = await open({
    directory: true,
  });
  if (typeof path === "string") {
    await readFolder(path);
  }
}

async function readFolder(path: string) {
  if (!fileListEl || !goBackBtn || !currentPathEl) return;

  currentFolderPath = path;
  currentPathEl.textContent = path;
  fileListEl.innerHTML = "";

  const parentDir: string | null = await invoke("get_parent_dir", { path });
  goBackBtn.hidden = parentDir === null;

  try {
    const entries: FsEntry[] = await invoke("read_dir", { path });

    entries.forEach((entry) => {
      const li = document.createElement("li");
      li.textContent = entry.is_dir ? `📁 ${entry.name}` : `📄 ${entry.name}`;

      li.addEventListener("click", async () => {
        const newPath = await join(path, entry.name);
        if (entry.is_dir) {
          await readFolder(newPath);
        } else {
          if (greetInputEl) {
            greetInputEl.value = newPath;
            readElem();
          }
        }
      });
      fileListEl.appendChild(li);
    });
  } catch (err) {
    console.error("Error reading directory:", err);
  }
}

async function goBack() {
  if (currentFolderPath) {
    const parentDir: string | null = await invoke("get_parent_dir", {
      path: currentFolderPath,
    });
    if (parentDir) {
      await readFolder(parentDir);
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  greetInputEl = document.querySelector("#fileName");
  greetMsgEl = document.querySelector("#fileCon");
  textboxEl = document.querySelector("#textbox");

  fileListEl = document.querySelector("#file-list");
  goBackBtn = document.querySelector("#goBack");
  currentPathEl = document.querySelector("#currentPath");

  document.querySelector("#fileGo")?.addEventListener("click", (e) => {
    e.preventDefault();
    readElem();
  });
  document.querySelector("#fileSave")?.addEventListener("click", (e) => {
    e.preventDefault();
    saveElem();
  });
  document.querySelector("#filePick")?.addEventListener("click", (e) => {
    e.preventDefault();
    pickFileElem();
  });
  document.querySelector("#pickFolder")?.addEventListener("click", (e) => {
    e.preventDefault();
    pickFolderElem();
  });
  goBackBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    goBack();
  });
});
