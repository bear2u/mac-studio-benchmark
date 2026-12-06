"use strict";

// Metadata and layer images have separate stores so an opacity adjustment
// writes only the small edit record. New jobs commit both stores atomically.
const archivedJobs = [
  {id:"christmas", name:"크리스마스 포스터", count:6},
  {id:"rigging", name:"캐릭터 리깅", count:11},
  {id:"bbox", name:"바운딩 박스 정물", count:6},
  {id:"mug", name:"파란 머그컵 정물", count:5, input:"samples/03-still-life.png", compositeName:"기존 레이어 합성본"}
];
const jobsDB = (() => {
  let opening, connection;
  function connect() {
    if (!opening) opening = new Promise((resolve, reject) => {
      const req = indexedDB.open("ming-image-studio-jobs", 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore("jobs", {keyPath:"id"});
        req.result.createObjectStore("images");
      };
      req.onsuccess = () => { connection = req.result; resolve(connection); };
      req.onerror = () => reject(req.error);
    }).catch(err => { opening = null; throw err; });
    return opening;
  }
  async function read(store, key) {
    const db = await connect();
    return new Promise((resolve, reject) => {
      const os = db.transaction(store).objectStore(store);
      const req = key === undefined ? os.getAll() : os.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function write(meta, images) {
    if (!connection) return connect().then(() => write(meta, images));
    const db = connection;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(images ? ["jobs","images"] : ["jobs"], "readwrite");
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error("작업 저장 실패"));
      tx.objectStore("jobs").put(meta);
      if (images) tx.objectStore("images").put(images, meta.id);
    });
  }
  return {read,write};
})();

async function loadArchivedImages(job) {
  const dir = "archive/" + job.id + "/";
  const paths = [job.input || dir+"input.png", dir+"composite.png"];
  for (let i=1; i<=job.count; i++) paths.push(dir+i+".png");
  const images = await Promise.all(paths.map(async path => {
    const r = await fetch(path);
    if (!r.ok) throw new Error("기존 작업의 이미지를 불러올 수 없습니다.");
    return r.blob();
  }));
  return {input: images[0], blobs: images.slice(1)};
}
