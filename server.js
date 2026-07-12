const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");
const path     = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

mongoose.connect("mongodb://127.0.0.1:27017/cornerstone")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.log("❌ DB Error:", err));

const validId = id => mongoose.Types.ObjectId.isValid(id);

const PatientSchema = new mongoose.Schema({
  name:String,age:Number,gender:String,diagnosis:String,
  status:{type:String,default:"Active"},phone:String,address:String,
  admissionDate:{type:Date,default:Date.now},expectedDischarge:Date,actualDischarge:Date,
  admissionStatus:{type:String,default:"Admitted"},programStage:{type:String,default:"Detox"},
  services:[String],primaryCounselor:String,psychologist:String,psychiatrist:String,
  emergencyContact:{name:String,relationship:String,phone:String},
  medicalHistory:String,treatmentPlan:String,dischargeSummary:String,
  progressNotes:[{note:String,date:{type:Date,default:Date.now},addedBy:String}],
  medications:[{name:String,dosage:String,prescribingDoctor:String,startDate:Date,endDate:Date}]
},{timestamps:true});

const TherapistSchema = new mongoose.Schema({
  name:String,specialty:String,phone:String,role:{type:String,default:"Therapist"},available:{type:Boolean,default:true}
},{timestamps:true});

const AppointmentSchema = new mongoose.Schema({
  patient:{type:mongoose.Schema.Types.ObjectId,ref:"Patient"},
  therapist:{type:mongoose.Schema.Types.ObjectId,ref:"Therapist"},
  date:Date,status:{type:String,default:"Pending"},
  appointmentType:{type:String,default:"Therapy Session"},notes:String
},{timestamps:true});

const DrugTestSchema = new mongoose.Schema({
  patient:{type:mongoose.Schema.Types.ObjectId,ref:"Patient"},
  testDate:Date,testType:String,result:{type:String,default:"Pending"},conductedBy:String,notes:String
},{timestamps:true});

const AssessmentSchema = new mongoose.Schema({
  patient:{type:mongoose.Schema.Types.ObjectId,ref:"Patient"},
  assessmentDate:Date,type:{type:String,default:"Psychological Assessment"},
  psychologist:String,findings:String,recommendations:String,nextReview:Date
},{timestamps:true});

const FamilyTherapySchema = new mongoose.Schema({
  patient:{type:mongoose.Schema.Types.ObjectId,ref:"Patient"},
  sessionDate:Date,therapist:String,attendees:String,
  sessionNotes:String,followUpDate:Date,followUpNotes:String,status:{type:String,default:"Completed"}
},{timestamps:true});

const AftercareSchema = new mongoose.Schema({
  patient:{type:mongoose.Schema.Types.ObjectId,ref:"Patient"},
  followUpDate:Date,followUpType:{type:String,default:"Phone Call"},
  status:{type:String,default:"Scheduled"},counselor:String,notes:String
},{timestamps:true});

const Patient       = mongoose.model("Patient",PatientSchema);
const Therapist     = mongoose.model("Therapist",TherapistSchema);
const Appointment   = mongoose.model("Appointment",AppointmentSchema);
const DrugTest      = mongoose.model("DrugTest",DrugTestSchema);
const Assessment    = mongoose.model("Assessment",AssessmentSchema);
const FamilyTherapy = mongoose.model("FamilyTherapy",FamilyTherapySchema);
const Aftercare     = mongoose.model("Aftercare",AftercareSchema);

async function seedDemo(){
  const count = await Patient.countDocuments();
  if(count > 0) return;
  console.log("🌱 Seeding demo data...");
  const pts = [
    {name:"Mutua Keith",age:26,gender:"Male",diagnosis:"Alcohol Use Disorder",status:"Active",programStage:"Primary Treatment",admissionStatus:"Admitted",phone:"0712 345 678",address:"Kithini, Makutano, Machakos",primaryCounselor:"Counselor Jane Mwangi",psychologist:"Dr. Sarah Wanjiku",psychiatrist:"Dr. James Ochieng",services:["Group Counseling","12 Step Program","Relapse Prevention","Individual Counseling (1-on-1)"],emergencyContact:{name:"Mutua Sr.",relationship:"Father",phone:"0722 000 001"},medicalHistory:"Alcohol dependence since 2020. Family history of substance abuse.",treatmentPlan:"12-week residential program. Group therapy 5x week. Individual sessions 2x week.",admissionDate:new Date(Date.now()-15*86400000),expectedDischarge:new Date(Date.now()+75*86400000)},
    {name:"Mary Obel",age:34,gender:"Female",diagnosis:"Heroin/Brown Sugar Addiction",status:"Active",programStage:"Detox",admissionStatus:"Admitted",phone:"0723 456 789",address:"Mlolongo, Machakos",primaryCounselor:"Counselor John Otieno",services:["Drug Testing & Screening","Psychiatric Care & Treatment","Psychological Assessments"],emergencyContact:{name:"Grace Obel",relationship:"Sister",phone:"0733 000 002"},medicalHistory:"Heroin use for 3 years. Previous detox attempt 2022.",treatmentPlan:"Medical detox followed by 12-week residential program.",admissionDate:new Date(Date.now()-5*86400000)},
    {name:"Peter Kariuki",age:41,gender:"Male",diagnosis:"Bhang/Marijuana Addiction",status:"Active",programStage:"Primary Treatment",admissionStatus:"Admitted",phone:"0734 567 890",address:"Athi River, Machakos",primaryCounselor:"Counselor Jane Mwangi",services:["Group Counseling","Psycho-educational Lectures","Family Therapy"],emergencyContact:{name:"Ruth Kariuki",relationship:"Wife",phone:"0744 000 003"},admissionDate:new Date(Date.now()-30*86400000)},
    {name:"Jane Wambui",age:28,gender:"Female",diagnosis:"Alcohol Use Disorder",status:"Under Observation",programStage:"Relapse Prevention",admissionStatus:"Admitted",phone:"0745 678 901",address:"Kitengela, Kajiado",primaryCounselor:"Counselor Peter Njeru",services:["Relapse Prevention","Spiritual Therapy","Aftercare & Follow-Up"],emergencyContact:{name:"James Wambui",relationship:"Husband",phone:"0755 000 004"},admissionDate:new Date(Date.now()-60*86400000)},
    {name:"John Mwangi",age:52,gender:"Male",diagnosis:"Cocaine Addiction",status:"Active",programStage:"Primary Treatment",admissionStatus:"Admitted",phone:"0756 789 012",address:"Nairobi CBD",primaryCounselor:"Counselor John Otieno",services:["Drug Testing & Screening","Individual Counseling (1-on-1)","Psychological Assessments"],emergencyContact:{name:"Anne Mwangi",relationship:"Wife",phone:"0766 000 005"},admissionDate:new Date(Date.now()-20*86400000)},
    {name:"Grace Akinyi",age:22,gender:"Female",diagnosis:"Miraa/Khat Addiction",status:"Active",programStage:"Detox",admissionStatus:"Day Patient",phone:"0767 890 123",address:"Eastleigh, Nairobi",primaryCounselor:"Counselor Jane Mwangi",services:["Group Counseling","Psycho-educational Lectures"],emergencyContact:{name:"David Akinyi",relationship:"Father",phone:"0777 000 006"},admissionDate:new Date(Date.now()-3*86400000)},
    {name:"Samuel Kipchoge",age:38,gender:"Male",diagnosis:"Alcohol Use Disorder",status:"Discharged",programStage:"Aftercare",admissionStatus:"Discharged",phone:"0778 901 234",address:"Eldoret, Uasin Gishu",primaryCounselor:"Counselor Peter Njeru",services:["Aftercare & Follow-Up","Relapse Prevention"],emergencyContact:{name:"Lydia Kipchoge",relationship:"Wife",phone:"0788 000 007"},dischargeSummary:"Completed full 12-week program. Attending weekly AA meetings. Sober for 2 months.",admissionDate:new Date(Date.now()-90*86400000),actualDischarge:new Date(Date.now()-5*86400000)},
    {name:"Rose Njeri",age:45,gender:"Female",diagnosis:"Prescription Drug Addiction",status:"Active",programStage:"Primary Treatment",admissionStatus:"Admitted",phone:"0789 012 345",address:"Karen, Nairobi",primaryCounselor:"Counselor John Otieno",psychologist:"Dr. Sarah Wanjiku",psychiatrist:"Dr. James Ochieng",services:["Psychiatric Care & Treatment","Psychological Assessments","Individual Counseling (1-on-1)","Family Therapy"],emergencyContact:{name:"Charles Njeri",relationship:"Husband",phone:"0799 000 008"},medicalHistory:"Prescription painkiller dependency following surgery 2021.",admissionDate:new Date(Date.now()-12*86400000)},
    {name:"David Omondi",age:31,gender:"Male",diagnosis:"Heroin/Brown Sugar Addiction",status:"Active",programStage:"Detox",admissionStatus:"Admitted",phone:"0700 123 456",address:"Kisumu City",primaryCounselor:"Counselor Jane Mwangi",services:["Drug Testing & Screening","Psychiatric Care & Treatment","Group Counseling"],emergencyContact:{name:"Mama Omondi",relationship:"Mother",phone:"0711 000 009"},admissionDate:new Date(Date.now()-7*86400000)},
    {name:"Fatuma Hassan",age:19,gender:"Female",diagnosis:"Bhang/Marijuana Addiction",status:"Active",programStage:"Detox",admissionStatus:"Admitted",phone:"0701 234 567",address:"Mombasa Island",primaryCounselor:"Counselor Peter Njeru",services:["Psycho-educational Lectures","Group Counseling","Spiritual Therapy"],emergencyContact:{name:"Hassan Omar",relationship:"Father",phone:"0712 000 010"},admissionDate:new Date(Date.now()-2*86400000)}
  ];
  await Patient.insertMany(pts);
  const tc = await Therapist.countDocuments();
  if(tc===0){
    await Therapist.insertMany([
      {name:"Dr. James Ochieng",specialty:"Psychiatric Care",role:"Psychiatrist",phone:"0720 111 001"},
      {name:"Dr. Sarah Wanjiku",specialty:"Psychological Assessments",role:"Psychologist",phone:"0720 111 002"},
      {name:"Counselor Jane Mwangi",specialty:"Addiction Counseling",role:"Addiction Counselor",phone:"0720 111 003"},
      {name:"Counselor John Otieno",specialty:"Individual & Group Therapy",role:"Addiction Counselor",phone:"0720 111 004"},
      {name:"Counselor Peter Njeru",specialty:"Family Therapy",role:"Therapist",phone:"0720 111 005"},
      {name:"Nurse Agnes Kamau",specialty:"Psychiatric Nursing",role:"Psychiatric Nurse",phone:"0720 111 006"}
    ]);
  }
  console.log("✅ Demo data seeded — 10 patients, 6 therapists!");
}
setTimeout(seedDemo,2000);

// PATIENT ROUTES
app.get("/patients", async(req,res)=>{try{const f={};if(req.query.status)f.status=req.query.status;if(req.query.search)f.$or=[{name:{$regex:req.query.search,$options:"i"}},{diagnosis:{$regex:req.query.search,$options:"i"}}];if(req.query.today==="true"){const s=new Date();s.setHours(0,0,0,0);const e=new Date();e.setHours(23,59,59,999);f.admissionDate={$gte:s,$lte:e};}res.json(await Patient.find(f).sort({createdAt:-1}));}catch(e){res.status(500).json({error:e.message});}});
app.get("/patients/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const p=await Patient.findById(req.params.id);if(!p)return res.status(404).json({message:"Not found"});res.json(p);}catch(e){res.status(500).json({error:e.message});}});
app.post("/patients", async(req,res)=>{try{const p=await new Patient(req.body).save();res.status(201).json({message:"✅ Saved",patient:p});}catch(e){res.status(400).json({error:e.message});}});
app.put("/patients/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{if(req.body.status==="Discharged"&&!req.body.actualDischarge)req.body.actualDischarge=new Date();const p=await Patient.findByIdAndUpdate(req.params.id,req.body,{new:true});if(!p)return res.status(404).json({message:"Not found"});res.json({message:"✅ Updated",patient:p});}catch(e){res.status(400).json({error:e.message});}});
app.post("/patients/:id/progress", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const p=await Patient.findByIdAndUpdate(req.params.id,{$push:{progressNotes:{note:req.body.note,addedBy:req.body.addedBy||"Staff"}}},{new:true});res.json({patient:p});}catch(e){res.status(400).json({error:e.message});}});
app.post("/patients/:id/medications", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const p=await Patient.findByIdAndUpdate(req.params.id,{$push:{medications:req.body}},{new:true});res.json({patient:p});}catch(e){res.status(400).json({error:e.message});}});
app.delete("/patients/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{await Patient.findByIdAndDelete(req.params.id);res.json({message:"✅ Deleted"});}catch(e){res.status(500).json({error:e.message});}});

// THERAPIST ROUTES
app.get("/therapists", async(req,res)=>{try{res.json(await Therapist.find().sort({createdAt:-1}));}catch(e){res.status(500).json({error:e.message});}});
app.post("/therapists", async(req,res)=>{try{const t=await new Therapist(req.body).save();res.status(201).json({therapist:t});}catch(e){res.status(400).json({error:e.message});}});
app.put("/therapists/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const t=await Therapist.findByIdAndUpdate(req.params.id,req.body,{new:true});res.json({therapist:t});}catch(e){res.status(400).json({error:e.message});}});
app.delete("/therapists/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{await Therapist.findByIdAndDelete(req.params.id);res.json({message:"✅ Deleted"});}catch(e){res.status(500).json({error:e.message});}});

// APPOINTMENT ROUTES
app.get("/appointments", async(req,res)=>{try{const f={};if(req.query.status)f.status=req.query.status;if(req.query.patient)f.patient=req.query.patient;if(req.query.today==="true"){const s=new Date();s.setHours(0,0,0,0);const e=new Date();e.setHours(23,59,59,999);f.date={$gte:s,$lte:e};}const apts=await Appointment.find(f).populate("patient","name diagnosis status").populate("therapist","name specialty").sort({date:1});res.json(apts);}catch(e){res.status(500).json({error:e.message});}});
app.post("/appointments", async(req,res)=>{try{const a=await new Appointment(req.body).save();await a.populate("patient","name diagnosis");await a.populate("therapist","name specialty");res.status(201).json({appointment:a});}catch(e){res.status(400).json({error:e.message});}});
app.put("/appointments/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const a=await Appointment.findByIdAndUpdate(req.params.id,req.body,{new:true}).populate("patient","name").populate("therapist","name");res.json({appointment:a});}catch(e){res.status(400).json({error:e.message});}});
app.delete("/appointments/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{await Appointment.findByIdAndDelete(req.params.id);res.json({message:"✅ Deleted"});}catch(e){res.status(500).json({error:e.message});}});

// DRUG TEST ROUTES
app.get("/drugtests", async(req,res)=>{try{const f={};if(req.query.patient)f.patient=req.query.patient;res.json(await DrugTest.find(f).populate("patient","name").sort({testDate:-1}));}catch(e){res.status(500).json({error:e.message});}});
app.post("/drugtests", async(req,res)=>{try{const t=await new DrugTest(req.body).save();await t.populate("patient","name");res.status(201).json({test:t});}catch(e){res.status(400).json({error:e.message});}});
app.put("/drugtests/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const t=await DrugTest.findByIdAndUpdate(req.params.id,req.body,{new:true}).populate("patient","name");res.json({test:t});}catch(e){res.status(400).json({error:e.message});}});
app.delete("/drugtests/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{await DrugTest.findByIdAndDelete(req.params.id);res.json({message:"✅ Deleted"});}catch(e){res.status(500).json({error:e.message});}});

// ASSESSMENT ROUTES
app.get("/assessments", async(req,res)=>{try{const f={};if(req.query.patient)f.patient=req.query.patient;res.json(await Assessment.find(f).populate("patient","name").sort({assessmentDate:-1}));}catch(e){res.status(500).json({error:e.message});}});
app.post("/assessments", async(req,res)=>{try{const a=await new Assessment(req.body).save();await a.populate("patient","name");res.status(201).json({assessment:a});}catch(e){res.status(400).json({error:e.message});}});
app.put("/assessments/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const a=await Assessment.findByIdAndUpdate(req.params.id,req.body,{new:true}).populate("patient","name");res.json({assessment:a});}catch(e){res.status(400).json({error:e.message});}});
app.delete("/assessments/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{await Assessment.findByIdAndDelete(req.params.id);res.json({message:"✅ Deleted"});}catch(e){res.status(500).json({error:e.message});}});

// FAMILY THERAPY ROUTES
app.get("/familytherapy", async(req,res)=>{try{const f={};if(req.query.patient)f.patient=req.query.patient;res.json(await FamilyTherapy.find(f).populate("patient","name").sort({sessionDate:-1}));}catch(e){res.status(500).json({error:e.message});}});
app.post("/familytherapy", async(req,res)=>{try{const s=await new FamilyTherapy(req.body).save();await s.populate("patient","name");res.status(201).json({session:s});}catch(e){res.status(400).json({error:e.message});}});
app.put("/familytherapy/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const s=await FamilyTherapy.findByIdAndUpdate(req.params.id,req.body,{new:true}).populate("patient","name");res.json({session:s});}catch(e){res.status(400).json({error:e.message});}});
app.delete("/familytherapy/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{await FamilyTherapy.findByIdAndDelete(req.params.id);res.json({message:"✅ Deleted"});}catch(e){res.status(500).json({error:e.message});}});

// AFTERCARE ROUTES
app.get("/aftercare", async(req,res)=>{try{const f={};if(req.query.patient)f.patient=req.query.patient;if(req.query.status)f.status=req.query.status;res.json(await Aftercare.find(f).populate("patient","name status").sort({followUpDate:1}));}catch(e){res.status(500).json({error:e.message});}});
app.post("/aftercare", async(req,res)=>{try{const a=await new Aftercare(req.body).save();await a.populate("patient","name");res.status(201).json({aftercare:a});}catch(e){res.status(400).json({error:e.message});}});
app.put("/aftercare/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{const a=await Aftercare.findByIdAndUpdate(req.params.id,req.body,{new:true}).populate("patient","name");res.json({aftercare:a});}catch(e){res.status(400).json({error:e.message});}});
app.delete("/aftercare/:id", async(req,res)=>{if(!validId(req.params.id))return res.status(400).json({message:"Invalid ID"});try{await Aftercare.findByIdAndDelete(req.params.id);res.json({message:"✅ Deleted"});}catch(e){res.status(500).json({error:e.message});}});

app.get("/", (req,res)=>{ res.sendFile(path.join(__dirname,"public","index.html")); });

const PORT = process.env.PORT || 5000;
app.listen(PORT, ()=>console.log(`🚀 Server running on port ${PORT}`));