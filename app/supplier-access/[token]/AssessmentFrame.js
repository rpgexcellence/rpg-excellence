export default function Frame({ children }) {
  return <main className="supplierAccess" style={{ maxWidth:1140,boxSizing:'border-box',overflowWrap:'anywhere',margin:"24px auto",padding:"0 18px 32px",fontFamily:"Arial,sans-serif",color:"#102748" }}>
    <header style={{ background:"linear-gradient(110deg,#102748,#075b5d)",color:"white",padding:20,borderRadius:10 }}>
      <img src="/supplier-rpg.webp" alt="RPG Excellence" width="243" height="81" style={{display:"block",background:"white",borderRadius:9,maxWidth:"100%",height:"auto"}}/><h1 style={{fontSize:"clamp(23px,4vw,34px)",margin:"18px 0 6px"}}>Supplier assurance assessment</h1>
    </header>
    {children}
  </main>;
}
