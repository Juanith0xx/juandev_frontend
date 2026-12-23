import QuoteEmail from "./QuoteEmail";
import {useEffect,useRef,useState} from "react";
import {FiMail,FiDownload,FiEye,FiX} from "react-icons/fi";
import api from "../../api/axios";

export default function ProjectReport({project,disabled,dirty,onDelivery}){
  const dialog=useRef(null);
  const [preview,setPreview]=useState("");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [mail,setMail]=useState(null);
  const [notice,setNotice]=useState("");
  async function compose(){
    setLoading(true);
    setError("");
    setNotice("");
    try{
      const {data}=await api.get("/quotes/status");
      if(data.connected)setMail(data);
      else if(data.ready)setError("Conecta Gmail desde Cotizaciones para enviar informes.");
      else setError(import.meta.env.DEV?"Gmail no está configurado en el servidor local. Inicia el backend con npm run dev:gmail.":"Falta configurar Gmail en el servidor.");
    }catch{setError("No se pudo verificar la conexión de Gmail.")}
    finally{setLoading(false)}
  }
  function closeEmail(email,saved,result){
    setMail(null);
    if(!email)return;
    if(saved){
      onDelivery({revision:result.revision,events:result.events});
      setNotice("Informe enviado a "+email+".");
    }else setNotice("Gmail confirmó el envío a "+email+", pero no se pudo confirmar el historial. Evita reenviarlo.");
  }
  const filename="Informe-"+project.ref+".pdf";
  const kind=project.progress===100?"Informe final":"Informe parcial";
  useEffect(()=>{
    if(!preview)return;
    dialog.current.showModal();
    return ()=>URL.revokeObjectURL(preview);
  },[preview]);
  async function generate(view){
    setLoading(true);
    setError("");
    try{
      const {data}=await api.get("/commercial-projects/"+project.id+"/report",{
        responseType:"blob",params:{revision:project.revision}
      });
      if(data.type!=="application/pdf")throw new Error();
      const url=URL.createObjectURL(data);
      if(view)setPreview(url);
      else{
        const link=document.createElement("a");
        link.download=filename;
        link.href=url;
        link.click();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
      }
    }catch(err){
      setError(err.response?.status===409?"El proyecto cambió. Recarga la ficha antes de generar el informe.":"No se pudo generar el informe PDF. Inténtalo de nuevo.");
    }finally{setLoading(false)}
  }
  const blocked=disabled||dirty||loading;
  return <section className="wf-report">
    <div className="quote-head">
      <div><strong>{dirty?"Informe del proyecto":kind}</strong>
        <small>{dirty?"Guarda el plan para generar el informe.":loading?"Procesando…":"Incluye hallazgos y capturas. Excluye notas internas y pagos."}</small>
      </div>
      <nav>
        <button disabled={blocked} onClick={()=>generate(true)}><FiEye/>Vista previa</button>
        <button disabled={blocked} onClick={()=>generate(false)}><FiDownload/>Descargar informe PDF</button>
        <button disabled={blocked} onClick={compose}><FiMail/>Enviar informe</button>
      </nav>
    </div>
    {mail && <QuoteEmail quote={{client:project.client,email:project.email,ref:project.ref}}
      report={{kind,name:project.name,progress:project.progress,revision:project.revision,url:"/commercial-projects/"+project.id+"/report"}}
      total={kind+" · "+project.progress+" %"} sender={mail.sender} signature={mail.signature}
      onClose={closeEmail} onPreview={setPreview}/>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    <dialog className="quote-preview" aria-label={kind} ref={dialog} onClose={()=>setPreview("")}>
      <div className="quote-head">
        <strong>{kind}</strong>
        <a download={filename} href={preview||undefined}><FiDownload/>Descargar PDF</a>
        <button onClick={()=>dialog.current.close()}><FiX/>Cerrar</button>
      </div>
      {preview && <iframe title={kind} src={preview}/>}
    </dialog>
  </section>;
}
