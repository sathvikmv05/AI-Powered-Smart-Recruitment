import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useJobs } from "../../context/JobContext";
import { useToast } from "../../context/ToastContext";
import { CollegeStudentDetailModal } from "./CollegeStudentDetailModal";
import { 
  Users, CheckCircle2, XCircle, Search, Award, 
  GraduationCap, Eye, FileText, Sparkles, Filter, Check, ShieldAlert,
  MapPin, BookOpen, ShieldCheck, Download
} from "lucide-react";

export function CollegeStudentManager() {
  const { currentUser } = useAuth();
  const { students, toggleStudentEligibility } = useJobs();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Filter students belonging to this college
  const collegeStudents = students.filter(s => 
    currentUser ? (s.collegeId === currentUser.id || s.collegeName === currentUser.name) : true
  );

  const filteredStudents = collegeStudents.filter(student => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = 
      student.name.toLowerCase().includes(term) ||
      (student.degree || "").toLowerCase().includes(term) ||
      (student.skills || []).some(sk => sk.toLowerCase().includes(term));

    const matchesStatus = 
      filterStatus === "all" ||
      (filterStatus === "eligible" && student.eligibilityCleared && student.placementStatus !== "Placed") ||
      (filterStatus === "placed" && student.placementStatus === "Placed") ||
      (filterStatus === "on_hold" && !student.eligibilityCleared);

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (student) => {
    if (student.placementStatus === "Placed") {
      return <span className="badge badge-emerald">🎉 Placed: {student.placedCompany}</span>;
    }
    if (!student.eligibilityCleared) {
      return <span className="badge badge-rose">⛔ On Hold / Disqualified</span>;
    }
    if (student.placementStatus === "In Process") {
      return <span className="badge badge-indigo">⏳ In Active Drives</span>;
    }
    return <span className="badge badge-cyan">✓ Placement Cleared</span>;
  };

  const handleExportCSV = () => {
    const headers = ["ID", "Name", "Email", "Degree", "GPA", "ATS_Score", "Eligibility", "Placement_Status"];
    const rows = filteredStudents.map(s => [
      s.id,
      `"${s.name}"`,
      s.email,
      `"${s.degree || ""}"`,
      s.gpa || "",
      s.resumeScore || 0,
      s.eligibilityCleared ? "Cleared" : "On Hold",
      `"${s.placementStatus || "In Process"}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `stanford_placement_records_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Exported institutional placement CSV.", "success");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      
      {/* Controls Bar */}
      <div className="panel" style={{ padding: "1.25rem 1.5rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
          
          <div style={{ position: "relative", minWidth: "260px", flex: 1, maxWidth: "400px" }}>
            <input
              type="text"
              className="input-control"
              placeholder="Search candidate name, major, or skill (e.g. React)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: "2.3rem" }}
            />
            <Search size={14} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          </div>

          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
            <button
              className={`btn btn-sm ${filterStatus === "all" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilterStatus("all")}
              style={{ fontSize: "0.74rem" }}
            >
              All ({collegeStudents.length})
            </button>
            <button
              className={`btn btn-sm ${filterStatus === "eligible" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilterStatus("eligible")}
              style={{ fontSize: "0.74rem" }}
            >
              Cleared ({collegeStudents.filter(s => s.eligibilityCleared && s.placementStatus !== "Placed").length})
            </button>
            <button
              className={`btn btn-sm ${filterStatus === "placed" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilterStatus("placed")}
              style={{ fontSize: "0.74rem" }}
            >
              Placed ({collegeStudents.filter(s => s.placementStatus === "Placed").length})
            </button>
            <button
              className={`btn btn-sm ${filterStatus === "on_hold" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilterStatus("on_hold")}
              style={{ fontSize: "0.74rem" }}
            >
              On Hold ({collegeStudents.filter(s => !s.eligibilityCleared).length})
            </button>

            <button
              onClick={handleExportCSV}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: "0.74rem", marginLeft: "0.5rem" }}
              title="Export CSV of filtered student placement records"
            >
              <Download size={13} /> Export CSV
            </button>
          </div>

        </div>
      </div>

      {/* Student Roster Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Candidate Record</th>
              <th>Academic Major</th>
              <th>GPA Transcript</th>
              <th>ATS Quality</th>
              <th>Placement Status</th>
              <th>Campus Clearance</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map(student => (
              <tr key={student.id}>
                
                {/* Candidate Info */}
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <img 
                      src={student.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"} 
                      alt={student.name} 
                      style={{ width: "36px", height: "36px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border-neutral)" }}
                    />
                    <div>
                      <div style={{ fontWeight: 750, color: "var(--text-primary)" }}>{student.name}</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{student.email}</div>
                    </div>
                  </div>
                </td>

                {/* Major */}
                <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                  {student.degree || "B.S. Computer Science"}
                </td>

                {/* GPA */}
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontWeight: 750, color: "var(--accent-primary)" }}>
                    <Award size={13} /> {student.gpa || "3.92"}
                  </div>
                  <div style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>Class of {student.graduationYear || "2026"}</div>
                </td>

                {/* ATS Score */}
                <td>
                  <span className="badge badge-indigo">
                    <Sparkles size={10} /> {student.resumeScore || 94}% ATS
                  </span>
                </td>

                {/* Placement Status */}
                <td>
                  {getStatusBadge(student)}
                </td>

                {/* Clearance Toggle */}
                <td>
                  <button
                    className={`btn btn-sm ${student.eligibilityCleared ? "btn-secondary" : "btn-primary"}`}
                    onClick={() => toggleStudentEligibility(student.id)}
                    style={{ fontSize: "0.7rem", padding: "0.2rem 0.55rem" }}
                  >
                    {student.eligibilityCleared ? (
                      <span style={{ color: "var(--accent-success)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                        <Check size={11} /> Cleared
                      </span>
                    ) : (
                      <span style={{ color: "var(--accent-danger)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                        <XCircle size={11} /> On Hold
                      </span>
                    )}
                  </button>
                </td>

                {/* Actions */}
                <td style={{ textAlign: "right" }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSelectedStudent(student)}
                    style={{ fontSize: "0.74rem" }}
                  >
                    <Eye size={12} /> View Dossier
                  </button>
                </td>

              </tr>
            ))}
            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
                  <Users size={32} style={{ opacity: "0.25", margin: "0 auto 0.5rem" }} />
                  <p style={{ margin: 0, fontSize: "0.85rem" }}>No students match your search criteria.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Full Dossier Modal */}
      <CollegeStudentDetailModal
        isOpen={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
        student={selectedStudent}
        onToggleClearance={(id) => {
          toggleStudentEligibility(id);
          setSelectedStudent(prev => prev ? ({ ...prev, eligibilityCleared: !prev.eligibilityCleared }) : null);
        }}
      />

    </div>
  );
}
