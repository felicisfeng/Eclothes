"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";

type Category = "top" | "bottom" | "outerwear" | "shoes" | "accessory";
type Tab = "closet" | "builder" | "saved" | "profile";

type ClothingItem = {
  id: string;
  name: string;
  category: Category;
  color: string;
  seasons: string[];
  occasions: string[];
  image: string;
  createdAt: string;
};

type Outfit = {
  id: string;
  name: string;
  itemIds: string[];
  occasion: string;
  notes: string;
  createdAt: string;
};

type Profile = {
  height: string;
  weight: string;
  bodyShape: string;
  stylePreference: string;
};

const categories: Array<{ id: Category | "all"; label: string }> = [
  { id: "all", label: "全部" },
  { id: "top", label: "上衣" },
  { id: "bottom", label: "下装" },
  { id: "outerwear", label: "外套" },
  { id: "shoes", label: "鞋" },
  { id: "accessory", label: "配饰" }
];

const categoryLabels: Record<Category, string> = {
  top: "上衣",
  bottom: "下装",
  outerwear: "外套",
  shoes: "鞋",
  accessory: "配饰"
};

const seasonOptions = ["春秋", "夏季", "冬季"];
const occasionOptions = ["通勤", "休闲", "正式", "运动", "旅行", "约会"];
const defaultProfile: Profile = {
  height: "",
  weight: "",
  bodyShape: "",
  stylePreference: ""
};

const store = {
  clothing: "eclothes.clothing",
  outfits: "eclothes.outfits",
  profile: "eclothes.profile"
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("closet");
  const [clothing, setClothing] = useState<ClothingItem[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [categoryFilter, setCategoryFilter] = useState<Category | "all">("all");
  const [selectedIds, setSelectedIds] = useState<Record<Category, string>>({
    top: "",
    bottom: "",
    outerwear: "",
    shoes: "",
    accessory: ""
  });
  const [itemForm, setItemForm] = useState({
    name: "",
    category: "top" as Category,
    color: "",
    seasons: ["春秋"],
    occasions: ["休闲"],
    image: ""
  });
  const [outfitName, setOutfitName] = useState("");
  const [outfitOccasion, setOutfitOccasion] = useState("休闲");
  const [outfitNotes, setOutfitNotes] = useState("");

  useEffect(() => {
    setClothing(readJson<ClothingItem[]>(store.clothing, []));
    setOutfits(readJson<Outfit[]>(store.outfits, []));
    setProfile(readJson<Profile>(store.profile, defaultProfile));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeJson(store.clothing, clothing);
  }, [clothing, ready]);

  useEffect(() => {
    if (ready) writeJson(store.outfits, outfits);
  }, [outfits, ready]);

  useEffect(() => {
    if (ready) writeJson(store.profile, profile);
  }, [profile, ready]);

  const filteredClothing = useMemo(() => {
    if (categoryFilter === "all") return clothing;
    return clothing.filter((item) => item.category === categoryFilter);
  }, [categoryFilter, clothing]);

  const selectedItems = useMemo(() => {
    return Object.values(selectedIds)
      .map((id) => clothing.find((item) => item.id === id))
      .filter(Boolean) as ClothingItem[];
  }, [clothing, selectedIds]);

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const image = await readFileAsDataUrl(file);
    setItemForm((current) => ({ ...current, image }));
  }

  function toggleListValue(field: "seasons" | "occasions", value: string) {
    setItemForm((current) => {
      const set = new Set(current[field]);
      if (set.has(value)) set.delete(value);
      else set.add(value);
      return { ...current, [field]: Array.from(set) };
    });
  }

  function addClothing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!itemForm.name.trim() || !itemForm.image) return;

    const item: ClothingItem = {
      id: createId(),
      name: itemForm.name.trim(),
      category: itemForm.category,
      color: itemForm.color.trim() || "未标注",
      seasons: itemForm.seasons,
      occasions: itemForm.occasions,
      image: itemForm.image,
      createdAt: new Date().toISOString()
    };

    setClothing((items) => [item, ...items]);
    setItemForm({
      name: "",
      category: "top",
      color: "",
      seasons: ["春秋"],
      occasions: ["休闲"],
      image: ""
    });
    setCategoryFilter("all");
  }

  function removeClothing(id: string) {
    setClothing((items) => items.filter((item) => item.id !== id));
    setOutfits((items) =>
      items
        .map((outfit) => ({
          ...outfit,
          itemIds: outfit.itemIds.filter((itemId) => itemId !== id)
        }))
        .filter((outfit) => outfit.itemIds.length > 0)
    );
    setSelectedIds((current) => {
      const next = { ...current };
      for (const key of Object.keys(next) as Category[]) {
        if (next[key] === id) next[key] = "";
      }
      return next;
    });
  }

  function saveOutfit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedItems.length < 2) return;
    const outfit: Outfit = {
      id: createId(),
      name: outfitName.trim() || `${outfitOccasion}搭配`,
      itemIds: selectedItems.map((item) => item.id),
      occasion: outfitOccasion,
      notes: outfitNotes.trim(),
      createdAt: new Date().toISOString()
    };
    setOutfits((items) => [outfit, ...items]);
    setOutfitName("");
    setOutfitNotes("");
    setActiveTab("saved");
  }

  function removeOutfit(id: string) {
    setOutfits((items) => items.filter((item) => item.id !== id));
  }

  return (
    <main className="app-shell">
      <section className="hero-band">
        <div>
          <p className="eyebrow">Personal Digital Closet</p>
          <h1>E-Clothes</h1>
          <p className="intro">记录衣物，快速组合，保存真实会穿的日常搭配。</p>
        </div>
        <div className="stats">
          <span>{clothing.length}</span>
          <small>件衣物</small>
          <span>{outfits.length}</span>
          <small>套搭配</small>
        </div>
      </section>

      <nav className="tabbar" aria-label="主导航">
        <button className={activeTab === "closet" ? "active" : ""} onClick={() => setActiveTab("closet")}>
          衣橱
        </button>
        <button className={activeTab === "builder" ? "active" : ""} onClick={() => setActiveTab("builder")}>
          搭配
        </button>
        <button className={activeTab === "saved" ? "active" : ""} onClick={() => setActiveTab("saved")}>
          收藏
        </button>
        <button className={activeTab === "profile" ? "active" : ""} onClick={() => setActiveTab("profile")}>
          我的
        </button>
      </nav>

      {activeTab === "closet" && (
        <section className="workspace two-column">
          <form className="panel form-panel" onSubmit={addClothing}>
            <div className="section-title">
              <h2>添加衣物</h2>
              <p>先用最少信息把衣柜建起来。</p>
            </div>

            <label className="image-picker">
              {itemForm.image ? <img src={itemForm.image} alt="衣物预览" /> : <span>上传照片</span>}
              <input accept="image/*" type="file" onChange={handleImageChange} />
            </label>

            <label>
              名称
              <input
                value={itemForm.name}
                onChange={(event) => setItemForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="白色衬衫"
              />
            </label>

            <div className="form-grid">
              <label>
                分类
                <select
                  value={itemForm.category}
                  onChange={(event) =>
                    setItemForm((current) => ({ ...current, category: event.target.value as Category }))
                  }
                >
                  {categories
                    .filter((category) => category.id !== "all")
                    .map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                颜色
                <input
                  value={itemForm.color}
                  onChange={(event) => setItemForm((current) => ({ ...current, color: event.target.value }))}
                  placeholder="米白"
                />
              </label>
            </div>

            <fieldset>
              <legend>季节</legend>
              <div className="chips">
                {seasonOptions.map((season) => (
                  <button
                    className={itemForm.seasons.includes(season) ? "chip selected" : "chip"}
                    key={season}
                    onClick={() => toggleListValue("seasons", season)}
                    type="button"
                  >
                    {season}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>场景</legend>
              <div className="chips">
                {occasionOptions.map((occasion) => (
                  <button
                    className={itemForm.occasions.includes(occasion) ? "chip selected" : "chip"}
                    key={occasion}
                    onClick={() => toggleListValue("occasions", occasion)}
                    type="button"
                  >
                    {occasion}
                  </button>
                ))}
              </div>
            </fieldset>

            <button className="primary-button" disabled={!itemForm.name.trim() || !itemForm.image}>
              保存到衣橱
            </button>
          </form>

          <div className="panel">
            <div className="section-title">
              <h2>我的衣橱</h2>
              <p>按分类快速查看已有单品。</p>
            </div>
            <div className="filter-row">
              {categories.map((category) => (
                <button
                  className={categoryFilter === category.id ? "filter active" : "filter"}
                  key={category.id}
                  onClick={() => setCategoryFilter(category.id)}
                >
                  {category.label}
                </button>
              ))}
            </div>
            <ClothingGrid items={filteredClothing} onRemove={removeClothing} />
          </div>
        </section>
      )}

      {activeTab === "builder" && (
        <section className="workspace builder-layout">
          <div className="panel">
            <div className="section-title">
              <h2>搭配板</h2>
              <p>从每个类别里选一件，先看组合关系。</p>
            </div>

            <div className="builder-preview">
              {selectedItems.length ? (
                selectedItems.map((item) => (
                  <article className="mini-card" key={item.id}>
                    <img src={item.image} alt={item.name} />
                    <strong>{item.name}</strong>
                    <span>{categoryLabels[item.category]}</span>
                  </article>
                ))
              ) : (
                <p className="empty-state">选择两件以上单品后，可以保存为常用搭配。</p>
              )}
            </div>

            <form className="save-outfit" onSubmit={saveOutfit}>
              <div className="form-grid">
                <label>
                  搭配名称
                  <input
                    value={outfitName}
                    onChange={(event) => setOutfitName(event.target.value)}
                    placeholder="周一通勤"
                  />
                </label>
                <label>
                  场景
                  <select value={outfitOccasion} onChange={(event) => setOutfitOccasion(event.target.value)}>
                    {occasionOptions.map((occasion) => (
                      <option key={occasion}>{occasion}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                备注
                <textarea
                  value={outfitNotes}
                  onChange={(event) => setOutfitNotes(event.target.value)}
                  placeholder="适合 18-24 摄氏度，搭一只黑色包。"
                />
              </label>
              <button className="primary-button" disabled={selectedItems.length < 2}>
                保存搭配
              </button>
            </form>
          </div>

          <div className="panel pick-list">
            <div className="section-title">
              <h2>选择单品</h2>
              <p>保留空位也可以，真实穿搭不必每项都有。</p>
            </div>
            {categories
              .filter((category) => category.id !== "all")
              .map((category) => (
                <label key={category.id}>
                  {category.label}
                  <select
                    value={selectedIds[category.id as Category]}
                    onChange={(event) =>
                      setSelectedIds((current) => ({
                        ...current,
                        [category.id]: event.target.value
                      }))
                    }
                  >
                    <option value="">不选择</option>
                    {clothing
                      .filter((item) => item.category === category.id)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} · {item.color}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
          </div>
        </section>
      )}

      {activeTab === "saved" && (
        <section className="workspace">
          <div className="panel">
            <div className="section-title">
              <h2>收藏搭配</h2>
              <p>把确定会穿的组合沉淀下来。</p>
            </div>
            {outfits.length ? (
              <div className="outfit-grid">
                {outfits.map((outfit) => {
                  const items = outfit.itemIds
                    .map((id) => clothing.find((item) => item.id === id))
                    .filter(Boolean) as ClothingItem[];
                  return (
                    <article className="outfit-card" key={outfit.id}>
                      <div className="outfit-images">
                        {items.map((item) => (
                          <img key={item.id} src={item.image} alt={item.name} />
                        ))}
                      </div>
                      <div>
                        <strong>{outfit.name}</strong>
                        <span>{outfit.occasion}</span>
                        {outfit.notes && <p>{outfit.notes}</p>}
                      </div>
                      <button className="text-button" onClick={() => removeOutfit(outfit.id)}>
                        删除
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="empty-state">还没有收藏搭配。去“搭配”里选几件衣物试试。</p>
            )}
          </div>
        </section>
      )}

      {activeTab === "profile" && (
        <section className="workspace">
          <form className="panel profile-panel">
            <div className="section-title">
              <h2>我的偏好</h2>
              <p>先记录轻量信息，后续可用于个性化推荐。</p>
            </div>
            <div className="form-grid">
              <label>
                身高
                <input
                  inputMode="numeric"
                  value={profile.height}
                  onChange={(event) => setProfile((current) => ({ ...current, height: event.target.value }))}
                  placeholder="cm"
                />
              </label>
              <label>
                体重
                <input
                  inputMode="decimal"
                  value={profile.weight}
                  onChange={(event) => setProfile((current) => ({ ...current, weight: event.target.value }))}
                  placeholder="kg"
                />
              </label>
            </div>
            <label>
              体型描述
              <input
                value={profile.bodyShape}
                onChange={(event) => setProfile((current) => ({ ...current, bodyShape: event.target.value }))}
                placeholder="梨形、H 型、肩宽、腿长等"
              />
            </label>
            <label>
              风格偏好
              <textarea
                value={profile.stylePreference}
                onChange={(event) => setProfile((current) => ({ ...current, stylePreference: event.target.value }))}
                placeholder="简洁通勤、日系休闲、少穿高饱和色..."
              />
            </label>
          </form>
        </section>
      )}
    </main>
  );
}

function ClothingGrid({
  items,
  onRemove
}: {
  items: ClothingItem[];
  onRemove: (id: string) => void;
}) {
  if (!items.length) {
    return <p className="empty-state">这里还是空的。先上传一件真实衣物，衣橱就开始长出来了。</p>;
  }

  return (
    <div className="clothing-grid">
      {items.map((item) => (
        <article className="clothing-card" key={item.id}>
          <img src={item.image} alt={item.name} />
          <div className="card-body">
            <strong>{item.name}</strong>
            <span>
              {categoryLabels[item.category]} · {item.color}
            </span>
            <small>
              {item.seasons.join(" / ")} · {item.occasions.join(" / ")}
            </small>
          </div>
          <button className="text-button" onClick={() => onRemove(item.id)}>
            删除
          </button>
        </article>
      ))}
    </div>
  );
}
