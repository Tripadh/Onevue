(function () {
  const { useState, useEffect } = React;
  const SECTIONS = ["Overview", "Profile", "Social links", "Interests & hobbies", "Favorites", "Quotes", "Custom cards", "Media & gallery", "Appearance", "Templates", "Website preview", "Website settings"];
  const TEMPLATES = [
    { id: "personal-minimal", version: "1.0.0", name: "Minimal Identity", summary: "Quiet typography, generous space, and a focused introduction." },
    { id: "personal-dark", version: "1.0.0", name: "Dark Expression", summary: "A dark, media-led page with layered, high contrast surfaces." },
    { id: "personal-creative", version: "1.0.0", name: "Creative Space", summary: "An expressive editorial layout for cards, interests, and a gallery." },
  ];
  const id = () => "per_" + Math.random().toString(36).slice(2, 11);
  const apiBase = () => window.OV_ENV?.API_BASE || "http://localhost:3000/api";
  const tokenFor = (session) => session?.token || window.OV?.core?.db?.get("session")?.token;

  function PersonalStudio({ session, profile, onSaved, onDirtyChange }) {
    const [tab, setTab] = useState("Overview");
    const [draft, setDraft] = useState(profile || {});
    const [config, setConfig] = useState(null);
    const [username, setUsername] = useState("");
    const [preview, setPreview] = useState(null);
    const [device, setDevice] = useState("desktop");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [dirty, setDirty] = useState(false);
    useEffect(() => setDraft(profile || {}), [profile]);
    useEffect(() => {
      onDirtyChange?.(dirty);
      return () => onDirtyChange?.(false);
    }, [dirty, onDirtyChange]);
    useEffect(() => {
      let live = true;
      const token = tokenFor(session);
      if (!token) return;
      fetch(`${apiBase()}/student/website/config`, { headers: { Authorization: `Bearer ${token}` } })
        .then((response) => response.ok ? response.json() : null)
        .then((data) => { if (live) { setConfig(data?.config || null); setUsername(data?.config?.username || ""); } })
        .catch(() => {});
      return () => { live = false; };
    }, [session]);
    useEffect(() => {
      const warn = (event) => { if (!dirty) return; event.preventDefault(); event.returnValue = ""; };
      window.addEventListener("beforeunload", warn);
      return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);
    const patch = (key, value) => { setDirty(true); setDraft((current) => ({ ...current, [key]: value })); };
    const authHeaders = (json = false) => ({ Authorization: `Bearer ${tokenFor(session)}`, ...(json ? { "Content-Type": "application/json" } : {}) });
    const requestConfig = async (changes) => {
      const response = await fetch(`${apiBase()}/student/website/config`, { method: "PUT", headers: authHeaders(true), body: JSON.stringify(changes) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Website settings could not be saved.");
      setConfig(data.config); setUsername(data.config?.username || username);
      return data.config;
    };
    const save = async () => {
      setBusy(true); setMessage("");
      try {
        const payload = { ...draft }; delete payload.appearance;
        const result = await window.OV.services.domainProfile.updateIdentityProfile("personal", payload);
        let websiteConfig = config;
        if (username.trim() && username.trim() !== (config?.username || "")) {
          const template = TEMPLATES.find((item) => item.id === activeTemplate) || TEMPLATES[0];
          websiteConfig = await requestConfig({ username: username.trim(), selectedTemplateId: template.id, selectedTemplateVersion: template.version });
        }
        if (draft.appearance && !websiteConfig) throw new Error("Claim a website username in Website settings before saving appearance options.");
        if (draft.appearance && websiteConfig) {
          const current = websiteConfig.customization || {};
          await requestConfig({ customization: { ...current, ...draft.appearance } });
        }
        setDraft(result.profile); onSaved(result.profile); setDirty(false);
        setMessage("Draft saved. Your public page changes only after you publish.");
      } catch (error) { setMessage(error.message || "Could not save your changes."); }
      finally { setBusy(false); }
    };
    const upload = async (file, purpose = "portfolio-image") => {
      const validation = window.OV.assetFiles?.validateAssetFile(purpose, file);
      if (validation) throw new Error(validation);
      const body = new FormData(); body.append("purpose", purpose); body.append("file", file);
      const response = await fetch(`${apiBase()}/assets`, { method: "POST", headers: { Authorization: `Bearer ${tokenFor(session)}` }, body });
      const data = await response.json();
      if (!response.ok || !data.asset?.assetId) throw new Error(data.message || "Upload failed.");
      return data.asset.assetId;
    };
    const uploadInto = async (field, file) => {
      try { setBusy(true); const assetId = await upload(file); patch(field, assetId); setMessage("Image uploaded. Save changes to attach it to your profile."); }
      catch (error) { setMessage(error.message); }
      finally { setBusy(false); }
    };
    const rowsFor = (key) => Array.isArray(draft[key]) ? draft[key] : [];
    const recordEditor = (key, label, fields) => {
      const rows = rowsFor(key);
      const choices = { provider: ["instagram","discord","github","x","youtube","twitch","spotify","linkedin","custom"], type: key === "media" ? ["image","youtube","spotify"] : ["text","image","link","highlight"] };
      return <section className="personal-editor-panel"><header><h2>{label}</h2><button className="btn btn-secondary" onClick={() => patch(key, [...rows, { id: id(), visibility: "public", visible: true, order: rows.length, ...(key === "media" ? { type: "image" } : {}), ...Object.fromEntries(fields.map((field) => [field, field === "type" && key === "media" ? "image" : ""])) }])}>Add item</button></header>{rows.map((row, index) => <article className="personal-record" key={row.id || index}>{fields.map((field) => <label key={field}>{field === "url" ? "HTTPS link" : field}{choices[field] ? <select value={row[field] || ""} onChange={(event) => patch(key, rows.map((item, i) => i === index ? { ...item, [field]: event.target.value } : item))}>{!row[field] && <option value="">Choose…</option>}{choices[field].map((choice) => <option key={choice} value={choice}>{choice}</option>)}</select> : <input value={row[field] || ""} onChange={(event) => patch(key, rows.map((item, i) => i === index ? { ...item, [field]: event.target.value } : item))} />}{field === "assetId" && <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload image" onChange={async(event)=>{const file=event.target.files?.[0]; if(!file)return;try{setBusy(true);const assetId=await upload(file,key==="media"?"portfolio-media":"portfolio-image");patch(key,rowsFor(key).map((item,i)=>i===index?{...item,assetId}:item));setMessage("Image uploaded. Save changes to attach it.");}catch(error){setMessage(error.message);}finally{setBusy(false);}}} />}</label>)}<label className="personal-visibility"><input type="checkbox" checked={row.visibility !== "private" && row.visible !== false} onChange={(event) => patch(key, rows.map((item, i) => i === index ? { ...item, visibility: event.target.checked ? "public" : "private", visible: event.target.checked } : item))} /> Visible publicly</label><div className="personal-row-actions"><button aria-label="Move up" onClick={() => patch(key, rows.map((item, i) => i === index ? { ...item, order: Math.max(0, index - 1) } : i === index - 1 ? { ...item, order: index } : item))}>↑</button><button aria-label="Move down" onClick={() => patch(key, rows.map((item, i) => i === index ? { ...item, order: index + 1 } : i === index + 1 ? { ...item, order: index } : item))}>↓</button><button onClick={() => patch(key, rows.filter((_, i) => i !== index))}>Remove</button></div></article>)}{!rows.length && <p className="personal-empty">Nothing here yet. Add your first item.</p>}</section>;
    };
    const loadPreview = async () => {
      setBusy(true); setMessage("");
      try {
        const response = await fetch(`${apiBase()}/student/website/preview`, { headers: authHeaders() });
        const data = await response.json();
        if (!response.ok || !data.dto) throw new Error(data.message || "Save your profile and website settings before previewing.");
        setPreview(data); setTab("Website preview");
      } catch (error) { setMessage(error.message); }
      finally { setBusy(false); }
    };
    const chooseTemplate = async (template) => {
      setBusy(true); setMessage("");
      try {
        const changes = { selectedTemplateId: template.id, selectedTemplateVersion: template.version };
        if (!config?.username && username.trim()) changes.username = username.trim();
        const next = await requestConfig(changes);
        setMessage(`${template.name} selected for your draft. Publish to make it public.`);
        if (preview) await loadPreview();
        return next;
      } catch (error) { setMessage(error.message); }
      finally { setBusy(false); }
    };
    const configuredTemplate = config?.selectedTemplateId;
    const activeTemplate = TEMPLATES.some((item) => item.id === configuredTemplate) ? configuredTemplate : "personal-minimal";
    const templateDefaults = activeTemplate === "personal-dark"
      ? { accentColor: "#a78bfa", backgroundColor: "#100e16", backgroundPreset: "aurora-gradient", fontPreset: "sans", layoutPreset: "editorial", motionPreset: "subtle" }
      : activeTemplate === "personal-creative"
        ? { accentColor: "#db4f91", backgroundColor: "#fff8fb", backgroundPreset: "soft-gradient", fontPreset: "serif", layoutPreset: "grid", motionPreset: "subtle" }
        : { accentColor: "#4547a8", backgroundColor: "#ffffff", backgroundPreset: "solid", fontPreset: "sans", layoutPreset: "centered", motionPreset: "subtle" };
    const appearance = draft.appearance || config?.customization || templateDefaults;
    const publicUrl = config?.username ? `https://onevue.me/p/${config.username}` : "";

    return <div className="personal-studio"><div className="personal-studio-heading"><div><span className="eyebrow">PERSONAL WEBSITE STUDIO</span><h1>Make this space yours.</h1><p>Edit your profile and draft website. Changes stay private until you publish.</p></div><button className="btn btn-primary" disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save draft"}</button></div>
      <nav className="personal-studio-tabs" aria-label="Personal website sections">{SECTIONS.map((item) => <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)}>{item}</button>)}</nav>
      {message && <p role="status" className="personal-save-state">{message}</p>}
      {tab === "Overview" && <section className="personal-editor-panel"><h2>Your website draft</h2><p>{publicUrl ? <>Public address: <a href={publicUrl} target="_blank" rel="noreferrer">{publicUrl}</a></> : "Claim a username in Website settings to set your public address."}</p><p>Selected design: {TEMPLATES.find((item) => item.id === activeTemplate)?.name || "Minimal Identity"}</p><div className="personal-studio-actions"><button className="btn btn-secondary" onClick={() => setTab("Profile")}>Edit profile</button><button className="btn btn-secondary" onClick={loadPreview}>Preview draft</button><button className="btn btn-secondary" onClick={() => setTab("Website settings")}>Website settings</button></div></section>}
      {tab === "Profile" && <section className="personal-editor-panel"><h2>Your profile</h2>{[["displayName","Display name"],["bio","Bio"],["location","Location"],["status","Status"],["statusMessage","Status message"]].map(([key,label])=><label key={key}>{label}{key === "bio" || key === "statusMessage" ? <textarea value={draft[key] || ""} maxLength={key === "bio" ? 1000 : 160} onChange={(e)=>patch(key,e.target.value)} /> : <input maxLength={key === "displayName" ? 100 : 100} value={draft[key] || ""} onChange={(e)=>patch(key,e.target.value)} />}</label>)}{[["avatarAssetId","Avatar"],["bannerAssetId","Banner"]].map(([key,label])=><label key={key}>{label}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event)=>event.target.files?.[0] && uploadInto(key,event.target.files[0])} /><small>JPEG, PNG, or WebP up to 5 MB. Upload is private to your account until attached to a published revision.</small>{draft[key] && <button type="button" className="btn btn-secondary" onClick={()=>patch(key,"")}>Remove {label.toLowerCase()}</button>}</label>)}</section>}
      {tab === "Social links" && recordEditor("socialLinks", "Social links", ["provider","label","url"])}
      {tab === "Interests & hobbies" && <>{recordEditor("interests","Interests",["title","description"])}{recordEditor("hobbies","Hobbies",["title","description"])}</>}
      {tab === "Favorites" && recordEditor("favorites", "Favorites", ["category","title","description"])}
      {tab === "Quotes" && recordEditor("quotes", "Quotes", ["text","author"])}
      {tab === "Custom cards" && recordEditor("cards", "Custom cards", ["type","title","description","url"])}
      {tab === "Media & gallery" && <section className="personal-editor-panel"><h2>Media and gallery</h2>{recordEditor("media","Gallery items",["type","assetId","providerId","caption"])}{rowsFor("media").map((row,index)=>row.type === "image" && <label className="personal-upload-row" key={`upload-${row.id || index}`}>Replace image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async(event)=>{const file=event.target.files?.[0]; if(!file)return; try{setBusy(true);const assetId=await upload(file,"portfolio-media");patch("media",rowsFor("media").map((item,i)=>i===index?{...item,assetId}:item));setMessage("Image uploaded. Save changes to attach it.");}catch(error){setMessage(error.message);}finally{setBusy(false);}}} /></label>)}</section>}
      {tab === "Appearance" && <section className="personal-editor-panel"><h2>Appearance</h2><label>Accent color<input type="color" value={appearance.accentColor || "#7559e8"} onChange={(e)=>patch("appearance",{...appearance,accentColor:e.target.value})} /></label><label>Background color<input type="color" value={appearance.backgroundColor || "#11131a"} onChange={(e)=>patch("appearance",{...appearance,backgroundColor:e.target.value})} /></label><label>Background style<select value={appearance.backgroundPreset || "solid"} onChange={(e)=>patch("appearance",{...appearance,backgroundPreset:e.target.value})}><option value="solid">Solid</option><option value="soft-gradient">Soft gradient</option><option value="aurora-gradient">Aurora gradient</option></select></label><label>Typography<select value={appearance.fontPreset || "sans"} onChange={(e)=>patch("appearance",{...appearance,fontPreset:e.target.value})}><option value="sans">Sans</option><option value="serif">Serif</option><option value="mono">Monospace</option></select></label><label>Layout<select value={appearance.layoutPreset || "centered"} onChange={(e)=>patch("appearance",{...appearance,layoutPreset:e.target.value})}><option value="centered">Centered</option><option value="editorial">Editorial</option><option value="grid">Gallery grid</option></select></label><label>Motion<select value={appearance.motionPreset || "subtle"} onChange={(e)=>patch("appearance",{...appearance,motionPreset:e.target.value})}><option value="off">Off</option><option value="subtle">Subtle</option></select></label><p className="personal-empty">Only validated appearance presets are accepted. Save this draft and publish explicitly to update the public page.</p></section>}
      {tab === "Templates" && <section className="personal-template-grid" aria-label="Personal templates">{TEMPLATES.map((template)=><article className={`personal-template-card ${activeTemplate===template.id?"selected":""}`} key={template.id}><span className={`personal-template-swatch ${template.id}`} aria-hidden="true"/><h2>{template.name}</h2><p>{template.summary}</p><button className="btn btn-secondary" disabled={busy || activeTemplate===template.id} onClick={()=>chooseTemplate(template)}>{activeTemplate===template.id?"Selected":"Use template"}</button></article>)}</section>}
      {tab === "Website preview" && <section className="personal-editor-panel"><header><div><h2>Draft preview</h2><p>Preview reads your saved draft and never publishes it.</p></div><div className="personal-studio-actions"><button className={device==="desktop"?"btn btn-primary":"btn btn-secondary"} onClick={()=>setDevice("desktop")}>Desktop</button><button className={device==="mobile"?"btn btn-primary":"btn btn-secondary"} onClick={()=>setDevice("mobile")}>Mobile</button><button className="btn btn-secondary" disabled={busy} onClick={loadPreview}>Refresh</button></div></header>{preview?.dto && window.PortfolioPreviewFrame ? <div className={`personal-preview-frame ${device}`}><window.PortfolioPreviewFrame dto={preview.dto} username={preview.config?.username || username} customization={preview.config?.customization} templateId={preview.config?.selectedTemplateId || activeTemplate} templateVersion={preview.config?.selectedTemplateVersion || "1.0.0"} height={device==="mobile"?760:720} /></div> : <p className="personal-empty">Save your profile, then refresh the preview to see your real website draft.</p>}</section>}
      {tab === "Website settings" && <section className="personal-editor-panel"><h2>Website settings</h2><label>Public username<input value={username} maxLength={30} onChange={(event)=>{setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9._-]/g,""));setDirty(true);}} placeholder="your-name" /></label><p className="personal-empty">Use 3–30 characters, starting and ending with a letter or number. Your public URL is onevue.me/p/{username || "username"}.</p><label>Selected template<select value={activeTemplate} onChange={(event)=>chooseTemplate(TEMPLATES.find((item)=>item.id===event.target.value))}><option value="personal-minimal">Minimal Identity</option><option value="personal-dark">Dark Expression</option><option value="personal-creative">Creative Space</option></select></label><button className="btn btn-primary" disabled={busy || !username.trim()} onClick={async()=>{setBusy(true);setMessage("");try{await requestConfig({username:username.trim(),selectedTemplateId:activeTemplate,selectedTemplateVersion:TEMPLATES.find((item)=>item.id===activeTemplate)?.version||"1.0.0"});setDirty(false);setMessage("Website settings saved as a draft.");}catch(error){setMessage(error.message);}finally{setBusy(false);}}}>Save website settings</button><p>Publishing, history, and rollback are available in the Website section of your dashboard.</p></section>}
      {tab !== "Website preview" && tab !== "Overview" && tab !== "Website settings" && <div className="personal-studio-footer"><span>{dirty ? "Unsaved edits are protected while this page is open." : "Draft changes remain private until you publish."}</span><button className="btn btn-primary" disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save draft"}</button></div>}
    </div>;
  }
  window.PersonalStudio = PersonalStudio;
})();
