import {useState} from "react";
import {FiCamera,FiPlus,FiTrash2} from "react-icons/fi";

async function screenshot(file){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10*1024*1024)
    throw new Error("Selecciona un PNG, JPG o WebP de hasta 10 MB.");
  const bitmap=await createImageBitmap(file);
  try{
    const canvas=document.createElement("canvas");
    for(const size of [1920,1440,1080,800]){
      const scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext("2d");
      ctx.fillStyle="#fff";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL("image/jpeg",0.85);
      if(data.length<=400000)return data;
    }
    throw new Error("Recorta la captura y vuelve a intentarlo.");
  }finally{bitmap.close()}
}

export default function PhaseFindings({items=[],update,locked,setBusy,count,imageSize}){
  const [error,setError]=useState("");
  function change(i,key,value){
    update(p=>p.findings[i][key]=value);
  }
  async function attach(i,file){
    if(!file)return;
    setBusy(true);
    setError("");
    try{
      const data=await screenshot(file);
      if(imageSize-items[i].image.length+data.length>4000000)
        throw new Error("Se alcanzó el límite de capturas del proyecto. Reduce o quita una imagen.");
      change(i,"image",data);
    }catch(err){
      setError(err.name==="Error"?err.message:"No se pudo procesar la captura.");
    }finally{setBusy(false)}
  }
  return <section className="wf-findings">
    <div className="quote-head">
      <h4>Hallazgos y evidencias · {items.length}</h4>
      <button disabled={locked||items.length>=30||count>=100} onClick={()=>{
        update(p=>(p.findings??=[]).push({title:"",priority:"Media",description:"",recommendation:"",image:""}));
      }}><FiPlus/>Agregar hallazgo</button>
    </div>
    {items.map((item,i)=><fieldset key={i} disabled={locked}>
      <div className="wf-picker">
        <label>Hallazgo {i+1}<input maxLength={120} required placeholder="Ej. Texto con bajo contraste"
          value={item.title} onChange={e=>change(i,"title",e.target.value)}/></label>
        <label>Prioridad<select value={item.priority} onChange={e=>change(i,"priority",e.target.value)}>
          {["Alta","Media","Baja"].map(v=><option key={v}>{v}</option>)}
        </select></label>
      </div>
      <div className="quote-fields">
        <label>Observación<textarea rows={3} maxLength={1500} value={item.description}
          onChange={e=>change(i,"description",e.target.value)}/></label>
        <label>Recomendación<textarea rows={3} maxLength={1500} value={item.recommendation}
          onChange={e=>change(i,"recommendation",e.target.value)}/></label>
      </div>
      {item.image && <a href={item.image} download={"evidencia-"+(i+1)+".jpg"}>
        <img src={item.image} alt={"Descargar captura de "+(item.title||"hallazgo "+(i+1))}/>
      </a>}
      <label><span><FiCamera/> {item.image?"Cambiar captura":"Adjuntar captura"} · PNG, JPG o WebP hasta 10 MB</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
          const file=e.target.files[0];
          e.target.value="";
          attach(i,file);
        }}/>
      </label>
      <div className="quote-head">
        {item.image && <button onClick={()=>change(i,"image","")}>Quitar captura</button>}
        <button onClick={()=>{
          if(window.confirm("¿Eliminar el hallazgo y su evidencia?"))update(p=>p.findings.splice(i,1));
        }}><FiTrash2/>Eliminar hallazgo</button>
      </div>
    </fieldset>)}
    {error && <p role="alert">{error}</p>}
  </section>;
}
