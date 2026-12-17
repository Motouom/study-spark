const saved = document.getElementById("saved");
for (const key of Object.keys(localStorage).filter((k) => k.startsWith("ss.public."))) {
  try {
    const item = JSON.parse(localStorage.getItem(key));
    if (!(item.expires > Date.now())) {
      localStorage.removeItem(key);
      continue;
    }
    const group = document.createElement("details"),
      heading = document.createElement("summary"),
      body = document.createElement("p"),
      remove = document.createElement("button");
    heading.textContent = item.title;
    body.style.whiteSpace = "pre-wrap";
    body.style.overflowWrap = "anywhere";
    body.textContent = item.text;
    remove.textContent = "Remove · Supprimer";
    remove.onclick = () => {
      localStorage.removeItem(key);
      group.remove();
    };
    group.append(heading, remove, body);
    saved.append(group);
  } catch {
    continue;
  }
}
