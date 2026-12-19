import React, { useState, useEffect } from "react";
import { initialStudents, initialRecruiters, initialColleges } from "../../services/mockData";
import { AdminUserDetailModal } from "./AdminUserDetailModal";
import { useToast } from "../../context/ToastContext";
import { adminAPI } from "../../services/api";
import { 
  Users, CheckCircle2, ShieldCheck, UserX, UserCheck, Search, 
  Award, GraduationCap, Briefcase, Building2, Filter, AlertTriangle, Eye
} from "lucide-react";

export function UserManagementView() {
  const { showToast } = useToast();

  const [students, setStudents] = useState(initialStudents);
  const [recruiters, setRecruiters] = useState(initialRecruiters.map(r => ({ ...r, status: "Active", verified: true })));
  const [colleges, setColleges] = useState([
    {
      id: "col_1",
      name: "Stanford University",
      headName: "Dr. Robert Sterling",
      email: "tpo@stanford.edu",
      role: "college",
      status: "Active",
      verified: true,
      studentsCount: 24,
      drivesCount: 2,
      logo: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100"
    },
    {
      id: "col_2",
      name: "Massachusetts Institute of Technology",
      headName: "Prof. Alan Turing",
      email: "placement@mit.edu",
      role: "college",
      status: "Active",
      verified: true,
      studentsCount: 18,
      drivesCount: 1,
      logo: "https://images.unsplash.com/photo-1562774053-701939374585?w=100"
    },
    {
      id: "col_pending_1",
      name: "UC Berkeley College of Computing",
      headName: "Dr. Karen Johnson",
      email: "placements@berkeley.edu",
      role: "college",
      status: "Pending Approval",
      verified: false,
      studentsCount: 30,
      drivesCount: 0,
      logo: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=100"
    }
  ]);

  const [search, setSearch] = useState("");
  const [userTab, setUserTab] = useState("all"); // "all" | "students" | "recruiters" | "colleges" | "pending"
  const [selectedUserModal, setSelectedUserModal] = useState(null);

  // Sync live users from MongoDB backend on mount
  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await adminAPI.getUsers("all");
        if (res.success && Array.isArray(res.users) && res.users.length > 0) {
          const liveStudents = res.users.filter(u => u.role === "student");
          const liveRecruiters = res.users.filter(u => u.role === "recruiter");
          const liveColleges = res.users.filter(u => u.role === "college");
          if (liveStudents.length > 0) {
            setStudents(prev => {
              const combined = [...liveStudents];
              prev.forEach(p => {
                if (!combined.some(c => c.id === p.id || c.email === p.email)) combined.push(p);
              });
              return combined;
            });
          }
          if (liveRecruiters.length > 0) {
            setRecruiters(prev => {
              const combined = [...liveRecruiters];
              prev.forEach(p => {
                if (!combined.some(c => c.id === p.id || c.email === p.email)) combined.push(p);
              });
              return combined;
            });
          }
          if (liveColleges.length > 0) {
            setColleges(prev => {
              const combined = [...liveColleges];
              prev.forEach(p => {
                if (!combined.some(c => c.id === p.id || c.email === p.email)) combined.push(p);
              });
              return combined;
            });
          }
        }
      } catch (e) {
        console.warn("Live users fetch fallback:", e);
      }
    }
    loadUsers();
  }, []);

  // Verification & Approval Actions
  const handleApprove = async (type, id) => {
    try {
      const res = await adminAPI.approveUser(id);
      if (res.success) {
        showToast("Registration approved and granted full platform access! ✓", "success");
      }
    } catch (e) {
      console.warn("Backend approve user fallback:", e);
    }
    if (type === "recruiter") {
      setRecruiters(prev => prev.map(r => (r.id === id || r._id === id) ? { ...r, status: "Active", verified: true, isVerified: true } : r));
    } else if (type === "college") {
      setColleges(prev => prev.map(c => (c.id === id || c._id === id) ? { ...c, status: "Active", verified: true, isVerified: true } : c));
    }
  };

  const handleReject = async (type, id) => {
    try {
      await adminAPI.rejectUser(id, "Account credentials could not be verified by platform administrators.");
      showToast("Registration rejected and notification sent.", "info");
    } catch (e) {
      console.warn("Backend reject user fallback:", e);
    }
    if (type === "recruiter") {
      setRecruiters(prev => prev.filter(r => r.id !== id && r._id !== id));
    } else if (type === "college") {
      setColleges(prev => prev.filter(c => c.id !== id && c._id !== id));
    }
  };

  const handleToggleStatus = async (type, id, currentStatus) => {
    const isSuspended = currentStatus === "Active";
    const newStatus = isSuspended ? "Suspended" : "Active";
    try {
      await adminAPI.toggleUserStatus(id, { isSuspended });
    } catch (e) {
      console.warn("Backend toggle status fallback:", e);
    }
    if (type === "student") {
      setStudents(prev => prev.map(s => (s.id === id || s._id === id) ? { ...s, status: newStatus, isSuspended } : s));
    } else if (type === "recruiter") {
      setRecruiters(prev => prev.map(r => (r.id === id || r._id === id) ? { ...r, status: newStatus, isSuspended } : r));
    } else if (type === "college") {
      setColleges(prev => prev.map(c => (c.id === id || c._id === id) ? { ...c, status: newStatus, isSuspended } : c));
    }
    showToast(`User status set to ${newStatus}`, "info");
  };

  const handleUpdateUser = (updatedUser) => {
    const type = selectedUserModal?.userType;
    if (type === "student") {
      setStudents(prev => prev.map(s => s.id === updatedUser.id ? updatedUser : s));
    } else if (type === "recruiter") {
      setRecruiters(prev => prev.map(r => r.id === updatedUser.id ? updatedUser : r));
    } else if (type === "college") {
      setColleges(prev => prev.map(c => c.id === updatedUser.id ? updatedUser : c));
    }
    showToast("User updated with enforced RBAC permissions!", "success");
  };

  // Pending approval counts
  const pendingCount = recruiters.filter(r => r.status === "Pending Approval").length + colleges.filter(c => c.status === "Pending Approval").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* Top Filter Bar */}
      <div className="panel" style={{ padding: "1.25rem 1.5rem" }}>
        <div className="flex-between" style={{ flexWrap: "wrap", gap: "1rem" }}>
          
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {[
              { id: "all", label: `All Stakeholders (${students.length + recruiters.length + colleges.length})` },
              { id: "students", label: `Students (${students.length})` },
              { id: "recruiters", label: `Recruiters (${recruiters.length})` },
              { id: "colleges", label: `Colleges (${colleges.length})` },
              { id: "pending", label: `Pending Approvals (${pendingCount})`, highlight: pendingCount > 0 },
            ].map(tab => (
              <button
                key={tab.id}
                className={`btn btn-sm ${userTab === tab.id ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setUserTab(tab.id)}
                style={{ fontSize: "0.78rem", color: tab.highlight ? "var(--color-amber, #d97706)" : undefined }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ position: "relative", minWidth: "260px", flex: 1, maxWidth: "380px" }}>
            <input
              type="text"
              className="input-control"
              placeholder="Search user name, email, university or company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: "2.3rem", fontSize: "0.82rem" }}
            />
            <Search size={15} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          </div>

        </div>
      </div>

      {/* Users Registry Table */}
      <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>User & Credentials</th>
                <th>Role & Domain</th>
                <th>Associated Entity</th>
                <th>RBAC Access Status</th>
                <th style={{ textAlign: "right" }}>Governance Action</th>
              </tr>
            </thead>
            <tbody>
              {/* STUDENTS */}
              {(userTab === "all" || userTab === "students") && (
                students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase())).map(s => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <img src={s.avatar} alt={s.name} style={{ width: "34px", height: "34px", borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border-subtle)" }} />
                        <div>
                          <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{s.name}</div>
                          <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{s.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-indigo" style={{ fontSize: "0.7rem" }}>Student</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{s.university}</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{s.degree} (GPA: {s.gpa})</div>
                    </td>
                    <td>
                      <span className={`badge ${s.status === "Suspended" ? "badge-rose" : "badge-emerald"}`} style={{ fontSize: "0.7rem" }}>
                        {s.status || "Active (UAG Verified)"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "0.4rem", justifyContent: "flex-end" }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedUserModal({ user: s, userType: "student" })}
                          style={{ fontSize: "0.72rem" }}
                        >
                          <Eye size={12} /> RBAC
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleToggleStatus("student", s.id, s.status || "Active")}
                          style={{ fontSize: "0.72rem", color: s.status === "Suspended" ? "#16a34a" : "#ef4444" }}
                        >
                          {s.status === "Suspended" ? "Activate" : "Suspend"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}

              {/* RECRUITERS */}
              {(userTab === "all" || userTab === "recruiters" || userTab === "pending") && (
                recruiters.filter(r => r.name.toLowerCase().includes(search.toLowerCase()) || r.company.toLowerCase().includes(search.toLowerCase())).map(r => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <img src={r.avatar} alt={r.name} style={{ width: "34px", height: "34px", borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border-subtle)" }} />
                        <div>
                          <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{r.name}</div>
                          <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{r.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-purple" style={{ fontSize: "0.7rem" }}>Recruiter</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{r.company}</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{r.hiringTeam || "Corporate"}</div>
                    </td>
                    <td>
                      <span className={`badge ${r.status === "Pending Approval" ? "badge-amber" : r.status === "Suspended" ? "badge-rose" : "badge-emerald"}`} style={{ fontSize: "0.7rem" }}>
                        {r.status || "Active"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "0.4rem", justifyContent: "flex-end" }}>
                        {r.status === "Pending Approval" ? (
                          <>
                            <button className="btn btn-primary btn-sm" onClick={() => handleApprove("recruiter", r.id)} style={{ fontSize: "0.72rem" }}>
                              Approve
                            </button>
                            <button className="btn btn-secondary btn-sm" onClick={() => handleReject("recruiter", r.id)} style={{ fontSize: "0.72rem", color: "#ef4444" }}>
                              Reject
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => setSelectedUserModal({ user: r, userType: "recruiter" })}
                              style={{ fontSize: "0.72rem" }}
                            >
                              <Eye size={12} /> RBAC
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleToggleStatus("recruiter", r.id, r.status || "Active")}
                              style={{ fontSize: "0.72rem", color: r.status === "Suspended" ? "#16a34a" : "#ef4444" }}
                            >
                              {r.status === "Suspended" ? "Activate" : "Suspend"}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}

              {/* COLLEGES */}
              {(userTab === "all" || userTab === "colleges" || userTab === "pending") && (
                colleges.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.headName.toLowerCase().includes(search.toLowerCase())).map(c => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <img src={c.logo} alt={c.name} style={{ width: "34px", height: "34px", borderRadius: "var(--radius-sm)", objectFit: "cover", border: "1px solid var(--border-subtle)" }} />
                        <div>
                          <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{c.name}</div>
                          <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{c.email} · {c.headName}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-cyan" style={{ fontSize: "0.7rem" }}>College TPO</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{c.studentsCount} Students Registered</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{c.drivesCount} Active Placement Drives</div>
                    </td>
                    <td>
                      <span className={`badge ${c.status === "Pending Approval" ? "badge-amber" : c.status === "Suspended" ? "badge-rose" : "badge-emerald"}`} style={{ fontSize: "0.7rem" }}>
                        {c.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "0.4rem", justifyContent: "flex-end" }}>
                        {c.status === "Pending Approval" ? (
                          <>
                            <button className="btn btn-primary btn-sm" onClick={() => handleApprove("college", c.id)} style={{ fontSize: "0.72rem" }}>
                              Approve
                            </button>
                            <button className="btn btn-secondary btn-sm" onClick={() => handleReject("college", c.id)} style={{ fontSize: "0.72rem", color: "#ef4444" }}>
                              Reject
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => setSelectedUserModal({ user: c, userType: "college" })}
                              style={{ fontSize: "0.72rem" }}
                            >
                              <Eye size={12} /> RBAC
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleToggleStatus("college", c.id, c.status || "Active")}
                              style={{ fontSize: "0.72rem", color: c.status === "Suspended" ? "#16a34a" : "#ef4444" }}
                            >
                              {c.status === "Suspended" ? "Activate" : "Suspend"}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin User Detail & RBAC Modal */}
      <AdminUserDetailModal
        isOpen={!!selectedUserModal}
        onClose={() => setSelectedUserModal(null)}
        user={selectedUserModal?.user}
        userType={selectedUserModal?.userType}
        onUpdateUser={handleUpdateUser}
      />

    </div>
  );
}
