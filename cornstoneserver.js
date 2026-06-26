const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect("mongodb://127.0.0.1:27017/cornerstone")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.log("❌ DB Error:", err));

const validId = id => mongoose.Types.ObjectId.isValid(id);

// ═══════════════════════════════════════════════════
// MODELS
// ═══════════════════════════════════════════════════

const PatientSchema = new mongoose.Schema({
  name:       { type: String, required: true },
  age:        { type: Number, required: true },
  gender:     { type: String, required: true },
  diagnosis:  { type: String, required: true },
  status:     { type: String, default: "Active" },
  phone:      String,
  address:    String,
  // Admission & Discharge
  admissionDate:       { type: Date, default: Date.now },
  expectedDischarge:   Date,
  actualDischarge:     Date,
  admissionStatus:     { type: String, default: "Admitted" }, // Admitted, Day Patient, Discharged
  // Care Team
  primaryCounselor:    String,
  psychologist:        String,
  psychiatrist:        String,
  // Program
  programStage:        { type: String, default: "Detox" }, // Detox, Primary Treatment, Relapse Prevention, Aftercare
  services:            [String],
  // Medical
  medicalHistory:      String,
  treatmentPlan:       String,
  dischargeSummary:    String,
  // Emergency contact
  emergencyContact:    { name: String, relationship: String, phone: String },
  // Progress notes
  progressNotes: [{
    note: String, date: { type: Date, default: Date.now }, addedBy: String
  }],
  // Medications
  medications: [{
    name: String, dosage: String, prescribingDoctor: String,
    startDate: Date, endDate: Date, active: { type: Boolean, default: true }
  }]
}, { timestamps: true });

const TherapistSchema = new mongoose.Schema({
  name:       { type: String, required: true },
  specialty:  { type: String, required: true },
  phone:      { type: String, required: true },
  email:      String,
  role:       { type: String, default: "Therapist" },
  available:  { type: Boolean, default: true }
}, { timestamps: true });

const AppointmentSchema = new mongoose.Schema({
  patient:         { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
  therapist:       { type: mongoose.Schema.Types.ObjectId, ref: "Therapist", required: true },
  date:            { type: Date, required: true },
  status:          { type: String, default: "Pending" },
  appointmentType: { type: String, default: "Therapy Session" },
  notes:           String
}, { timestamps: true });

// Drug Testing
const DrugTestSchema = new mongoose.Schema({
  patient:     { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
  testDate:    { type: Date, required: true },
  testType:    { type: String, required: true },
  result:      { type: String, required: true }, // Positive / Negative / Pending
  conductedBy: String,
  notes:       String
}, { timestamps: true });

// Psychological Assessments
const AssessmentSchema = new mongoose.Schema({
  patient:        { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
  assessmentDate: { type: Date, required: true },
  psychologist:   String,
  type:           { type: String, default: "Psychological Assessment" },
  findings:       String,
  recommendations:String,
  nextReview:     Date
}, { timestamps: true });

// Family Therapy Sessions
const FamilyTherapySchema = new mongoose.Schema({
  patient:       { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
  sessionDate:   { type: Date, required: true },
  therapist:     String,
  attendees:     String,
  sessionNotes:  String,
  followUpDate:  Date,
  followUpNotes: String,
  status:        { type: String, default: "Completed" }
}, { timestamps: true });

// Aftercare & Follow-Up
const AftercareSchema = new mongoose.Schema({
  patient:         { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
  dischargeDate:   Date,
  followUpDate:    { type: Date, required: true },
  followUpType:    { type: String, default: "Phone Call" },
  status:          { type: String, default: "Scheduled" }, // Scheduled, Completed, Missed
  counselor:       String,
  notes:           String
}, { timestamps: true });

const Patient      = mongoose.model("Patient",      PatientSchema);
const Therapist    = mongoose.model("Therapist",    TherapistSchema);
const Appointment  = mongoose.model("Appointment",  AppointmentSchema);
const DrugTest     = mongoose.model("DrugTest",     DrugTestSchema);
const Assessment   = mongoose.model("Assessment",   AssessmentSchema);
const FamilyTherapy= mongoose.model("FamilyTherapy",FamilyTherapySchema);
const Aftercare    = mongoose.model("Aftercare",    AftercareSchema);

// ═══════════════════════════════════════════════════
// PATIENT ROUTES
// ═══════════════════════════════════════════════════
app.get("/patients", async (req, res) => {
  try {
    const f = {};
    if (req.query.status) f.status = req.query.status;
    if (req.query.search) f.$or = [
      { name: { $regex: req.query.search, $options: "i" } },
      { diagnosis: { $regex: req.query.search, $options: "i" } }
    ];
    if (req.query.today === "true") {
      const s = new Date(); s.setHours(0,0,0,0);
      const e = new Date(); e.setHours(23,59,59,999);
      f.admissionDate = { $gte: s, $lte: e };
    }
    res.json(await Patient.find(f).sort({ createdAt: -1 }));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/patients/stats", async (req, res) => {
  try {
    const [total, active, discharged, obs] = await Promise.all([
      Patient.countDocuments(),
      Patient.countDocuments({ status: "Active" }),
      Patient.countDocuments({ status: "Discharged" }),
      Patient.countDocuments({ status: "Under Observation" })
    ]);
    res.json({ total, active, discharged, observation: obs });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/patients/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const p = await Patient.findById(req.params.id);
    if (!p) return res.status(404).json({ message: "Patient not found" });
    res.json(p);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post("/patients", async (req, res) => {
  try {
    const p = await new Patient(req.body).save();
    res.status(201).json({ message: "✅ Patient saved", patient: p });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.put("/patients/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    if (req.body.status === "Discharged" && !req.body.actualDischarge) req.body.actualDischarge = new Date();
    const p = await Patient.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ message: "Patient not found" });
    res.json({ message: "✅ Patient updated", patient: p });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.post("/patients/:id/progress", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const p = await Patient.findByIdAndUpdate(req.params.id,
      { $push: { progressNotes: { note: req.body.note, addedBy: req.body.addedBy || "Staff" } } },
      { new: true });
    res.json({ message: "✅ Progress note added", patient: p });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.post("/patients/:id/medications", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const p = await Patient.findByIdAndUpdate(req.params.id,
      { $push: { medications: req.body } }, { new: true });
    res.json({ message: "✅ Medication added", patient: p });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.delete("/patients/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const p = await Patient.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ message: "Patient not found" });
    res.json({ message: "✅ Patient deleted" });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════
// THERAPIST ROUTES
// ═══════════════════════════════════════════════════
app.get("/therapists", async (req, res) => {
  try { res.json(await Therapist.find().sort({ createdAt: -1 })); }
  catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/therapists/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const t = await Therapist.findById(req.params.id);
    if (!t) return res.status(404).json({ message: "Therapist not found" });
    res.json(t);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post("/therapists", async (req, res) => {
  try {
    const t = await new Therapist(req.body).save();
    res.status(201).json({ message: "✅ Therapist saved", therapist: t });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.put("/therapists/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const t = await Therapist.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!t) return res.status(404).json({ message: "Therapist not found" });
    res.json({ message: "✅ Therapist updated", therapist: t });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.delete("/therapists/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const t = await Therapist.findByIdAndDelete(req.params.id);
    if (!t) return res.status(404).json({ message: "Therapist not found" });
    res.json({ message: "✅ Therapist deleted" });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════
// APPOINTMENT ROUTES
// ═══════════════════════════════════════════════════
app.get("/appointments", async (req, res) => {
  try {
    const f = {};
    if (req.query.status)  f.status  = req.query.status;
    if (req.query.patient) f.patient = req.query.patient;
    if (req.query.today === "true") {
      const s = new Date(); s.setHours(0,0,0,0);
      const e = new Date(); e.setHours(23,59,59,999);
      f.date = { $gte: s, $lte: e };
    }
    const apts = await Appointment.find(f)
      .populate("patient",  "name diagnosis status")
      .populate("therapist","name specialty")
      .sort({ date: 1 });
    res.json(apts);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/appointments/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const a = await Appointment.findById(req.params.id).populate("patient").populate("therapist");
    if (!a) return res.status(404).json({ message: "Appointment not found" });
    res.json(a);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post("/appointments", async (req, res) => {
  try {
    const [pt, th] = await Promise.all([Patient.findById(req.body.patient), Therapist.findById(req.body.therapist)]);
    if (!pt) return res.status(404).json({ message: "Patient not found" });
    if (!th) return res.status(404).json({ message: "Therapist not found" });
    const a = await new Appointment(req.body).save();
    await a.populate("patient","name diagnosis");
    await a.populate("therapist","name specialty");
    res.status(201).json({ message: "✅ Appointment booked", appointment: a });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.put("/appointments/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const a = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate("patient","name diagnosis").populate("therapist","name specialty");
    if (!a) return res.status(404).json({ message: "Appointment not found" });
    res.json({ message: "✅ Appointment updated", appointment: a });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.delete("/appointments/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const a = await Appointment.findByIdAndDelete(req.params.id);
    if (!a) return res.status(404).json({ message: "Appointment not found" });
    res.json({ message: "✅ Appointment deleted" });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════
// DRUG TESTING ROUTES
// ═══════════════════════════════════════════════════
app.get("/drugtests", async (req, res) => {
  try {
    const f = {};
    if (req.query.patient) f.patient = req.query.patient;
    const tests = await DrugTest.find(f).populate("patient","name").sort({ testDate: -1 });
    res.json(tests);
  } catch(e) { res.status(500).json({ error: e.message }); }
});
app.post("/drugtests", async (req, res) => {
  try {
    const t = await new DrugTest(req.body).save();
    await t.populate("patient","name");
    res.status(201).json({ message: "✅ Drug test recorded", test: t });
  } catch(e) { res.status(400).json({ error: e.message }); }
});
app.put("/drugtests/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const t = await DrugTest.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate("patient","name");
    if (!t) return res.status(404).json({ message: "Not found" });
    res.json({ message: "✅ Drug test updated", test: t });
  } catch(e) { res.status(400).json({ error: e.message }); }
});
app.delete("/drugtests/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    await DrugTest.findByIdAndDelete(req.params.id);
    res.json({ message: "✅ Drug test deleted" });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════
// PSYCHOLOGICAL ASSESSMENTS ROUTES
// ═══════════════════════════════════════════════════
app.get("/assessments", async (req, res) => {
  try {
    const f = {};
    if (req.query.patient) f.patient = req.query.patient;
    const items = await Assessment.find(f).populate("patient","name").sort({ assessmentDate: -1 });
    res.json(items);
  } catch(e) { res.status(500).json({ error: e.message }); }
});
app.post("/assessments", async (req, res) => {
  try {
    const a = await new Assessment(req.body).save();
    await a.populate("patient","name");
    res.status(201).json({ message: "✅ Assessment recorded", assessment: a });
  } catch(e) { res.status(400).json({ error: e.message }); }
});
app.put("/assessments/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const a = await Assessment.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate("patient","name");
    if (!a) return res.status(404).json({ message: "Not found" });
    res.json({ message: "✅ Assessment updated", assessment: a });
  } catch(e) { res.status(400).json({ error: e.message }); }
});
app.delete("/assessments/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    await Assessment.findByIdAndDelete(req.params.id);
    res.json({ message: "✅ Assessment deleted" });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════
// FAMILY THERAPY ROUTES
// ═══════════════════════════════════════════════════
app.get("/familytherapy", async (req, res) => {
  try {
    const f = {};
    if (req.query.patient) f.patient = req.query.patient;
    const items = await FamilyTherapy.find(f).populate("patient","name").sort({ sessionDate: -1 });
    res.json(items);
  } catch(e) { res.status(500).json({ error: e.message }); }
});
app.post("/familytherapy", async (req, res) => {
  try {
    const s = await new FamilyTherapy(req.body).save();
    await s.populate("patient","name");
    res.status(201).json({ message: "✅ Family therapy session saved", session: s });
  } catch(e) { res.status(400).json({ error: e.message }); }
});
app.put("/familytherapy/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const s = await FamilyTherapy.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate("patient","name");
    if (!s) return res.status(404).json({ message: "Not found" });
    res.json({ message: "✅ Session updated", session: s });
  } catch(e) { res.status(400).json({ error: e.message }); }
});
app.delete("/familytherapy/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    await FamilyTherapy.findByIdAndDelete(req.params.id);
    res.json({ message: "✅ Session deleted" });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════
// AFTERCARE ROUTES
// ═══════════════════════════════════════════════════
app.get("/aftercare", async (req, res) => {
  try {
    const f = {};
    if (req.query.patient) f.patient = req.query.patient;
    if (req.query.status)  f.status  = req.query.status;
    const items = await Aftercare.find(f).populate("patient","name status").sort({ followUpDate: 1 });
    res.json(items);
  } catch(e) { res.status(500).json({ error: e.message }); }
});
app.post("/aftercare", async (req, res) => {
  try {
    const a = await new Aftercare(req.body).save();
    await a.populate("patient","name");
    res.status(201).json({ message: "✅ Aftercare record saved", aftercare: a });
  } catch(e) { res.status(400).json({ error: e.message }); }
});
app.put("/aftercare/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    const a = await Aftercare.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate("patient","name");
    if (!a) return res.status(404).json({ message: "Not found" });
    res.json({ message: "✅ Aftercare updated", aftercare: a });
  } catch(e) { res.status(400).json({ error: e.message }); }
});
app.delete("/aftercare/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
  try {
    await Aftercare.findByIdAndDelete(req.params.id);
    res.json({ message: "✅ Aftercare deleted" });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════
// DASHBOARD STATS
// ═══════════════════════════════════════════════════
app.get("/stats", async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const todayEnd = new Date(); todayEnd.setHours(23,59,59,999);
    const [totalPt, activePt, totalTh, totalApt, todayApt, pendingAC, pendingTests] = await Promise.all([
      Patient.countDocuments(),
      Patient.countDocuments({ status: "Active" }),
      Therapist.countDocuments(),
      Appointment.countDocuments(),
      Appointment.countDocuments({ date: { $gte: today, $lte: todayEnd } }),
      Aftercare.countDocuments({ status: "Scheduled" }),
      DrugTest.countDocuments({ result: "Pending" })
    ]);
    res.json({ totalPt, activePt, totalTh, totalApt, todayApt, pendingAC, pendingTests });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/", (req, res) => res.json({ message: "🏥 Cornerstone Rehab API v4.0" }));

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
