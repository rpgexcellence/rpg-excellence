const document=(id,series,number,title,document_type,standard,revision,status,review_date,owner,site,awaitingApproval=false)=>({id:"DEMO-APP-"+id,series_id:"DEMO-SERIES-"+series,document_number:number,title,document_type,standard,standardLabels:[standard],revision,status,review_date,owner_person_id:owner?"DEMO-P-"+owner:null,ownerName:owner,applicability:site?"site":"company",sites:site?[site]:[],awaitingApproval,classifications:[standard]});
export const demoApprovals={name:"Fictional aerospace portfolio",today:"2026-12-19",reviewsAvailable:true,sitesAvailable:true,ownerNamesAvailable:true,records:[
 document("01","01","DEMO-APP-001","UK CAA Part-145 approval certificate","Certificate","UK CAA Part-145","3","current","2027-01-10","Compliance manager","Maintenance site"),
 document("02","02","DEMO-CAP-001","EASA Part-145 capability schedule","Register","EASA Part-145","4","current","2026-12-10","Quality manager","Maintenance site"),
 document("03","03","DEMO-APP-002","AS9100 certification document","Certificate","AS9100","2","current",null,"Quality manager",null),
 document("04","04","DEMO-CAP-002","Aircraft component capability list","Register","EASA Part-145","1","in_review",null,"Engineering lead","Component workshop",true),
 document("05","05","DEMO-APP-003","Defence authorisation evidence","Certificate","AQAP","1","approved",null,"Compliance manager",null),
 document("06","02","DEMO-CAP-001","EASA Part-145 capability schedule","Register","EASA Part-145","3","superseded","2026-10-01","Quality manager","Maintenance site"),
 document("07","07","DEMO-APP-004","Aviation equipment approval evidence","Procedure","AS9100","1","draft",null,null,"Component workshop"),
 document("08","08","DEMO-CAP-003","Aerospace production capability matrix","Register","AS9100","2","current","2027-02-08","Engineering lead","Component workshop")
]};
