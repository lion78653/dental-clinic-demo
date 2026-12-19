import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { useClinic } from "../../context/ClinicContext";
import { validateGalleryForm, GALLERY_CATEGORIES } from '../../lib/validation';
import {
  validateScheduleForm,
  scheduleHasErrors,
  withDayHours,
  DAY_NAMES,
  allDaysSame,
  summarizeDay,
} from "../../lib/validation";
import { AccordionItem } from "../../components/Accordion";
import { ValidatedInput } from "../../components/ValidatedInput";
import { validateTreatmentForm } from "../../lib/validation";
import { Modal, ConfirmDialog, useScrollLock } from '../../components/Modal';
import { createPortal } from 'react-dom';
import {
  CATEGORY_ORDER,
  categoriesFrom,
  normalizeCategory,
} from "../../lib/categories";
import {
  validateClinicName,
  validateDoctorName,
  validateDoctorTitle,
  validateCategory,
  validateArea,
  validateAddress,
  validateBio,
  validateClinicPhone,
  validateWhatsapp,
  validateWhatsappStart,
  validateMapsLink,
  validateMapEmbed,
  extractEmbedSrc,
  cleanPastedPhone,
} from "../../lib/validation";
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Search,
  Filter,
  LogOut,
  Settings,
  LayoutDashboard,
  Image as ImageIcon,
  MessageSquare,
  User,
  Phone,
  Mail,
  Edit3,
  Trash2,
  Plus,
  Save,
  ChevronRight,
  MessageCircle,
  Menu,
  X,
} from "lucide-react";
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
const API = `${BACKEND_URL}/api`;

// Strips any formatting/country code and returns just the last 10 digits, for pre-filling phone/WhatsApp inputs
const extractTenDigits = (value) =>
  String(value || "")
    .replace(/\D/g, "")
    .slice(-10);
const FieldError = ({ id, message }) =>
  message ? (
    <p id={id} role="alert" className="text-sm text-red-600">
      {message}
    </p>
  ) : null;
const ADMIN_LABEL = "block text-xs font-bold text-[#374151]";
// One place to change the size of every dropdown on the Schedule page
const selectClass = (bad = false, extra = "") =>
  `${extra} bg-white border ${bad ? "border-red-400" : "border-[#D5CFBF]"} px-3 py-2.5 sm:py-2 rounded-lg text-xs font-semibold outline-none`;
const SOCIAL_PLATFORMS = ["Instagram", "Facebook", "YouTube", "LinkedIn"];
const SOCIAL_HINTS = {
  Instagram: "https://instagram.com/yourclinic",
  Facebook: "https://facebook.com/yourclinic",
  YouTube: "https://youtube.com/@yourclinic",
  LinkedIn: "https://linkedin.com/in/yourname",
};
const socialRowError = (link) => {
  const url = String(link.url || "").trim();
  if (!link.platform) return "Please select a platform, or remove this row.";
  if (!SOCIAL_PLATFORMS.includes(link.platform))
    return "This platform is not supported. Please choose one from the list, or remove this row.";
  if (!url)
    return `The ${link.platform} link is empty. Please paste the link, or remove this row.`;
  if (!/^https:\/\//i.test(url)) return "The link must start with https://";
  return "";
};

export const AdminDashboard = () => {
  const { user, logout, loading: authLoading } = useAuth();
  const { refreshClinicData, clinicInfo } = useClinic();
  const navigate = useNavigate();

  // Active Tab: overview, appointments, schedule, content, treatments, gallery, testimonials, enquiries
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileTabMenuOpen, setMobileTabMenuOpen] = useState(false);
    useScrollLock(mobileTabMenuOpen);

  // Overview Stats
  const [stats, setStats] = useState(null);

  // Appointments
  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  // Schedule Settings
  const [scheduleData, setScheduleData] = useState(null);
  const [sameHours, setSameHours] = useState(null); // null until the schedule has loaded
  const [openDay, setOpenDay] = useState(null);
  const [confirmSame, setConfirmSame] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Content Settings
  const [contentData, setContentData] = useState(null);
  const [socialSeen, setSocialSeen] = useState({});
  const [socialShowAll, setSocialShowAll] = useState(false);
  const [socialAttempt, setSocialAttempt] = useState(0);

  // After a blocked Save, scroll to the first social link problem
  useEffect(() => {
    if (socialAttempt === 0) return;
    const el = document.querySelector('[data-social-error="true"]');
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [socialAttempt]);
  const [savingContent, setSavingContent] = useState(false);

  // Treatments
  const [treatmentsList, setTreatmentsList] = useState([]);
  const [editingTreatment, setEditingTreatment] = useState(null);
  const [phoneDigits, setPhoneDigits] = useState("");
  const [whatsappDigits, setWhatsappDigits] = useState("");
  const [contentSubmitted, setContentSubmitted] = useState(false);
  const [contentAttempt, setContentAttempt] = useState(0);

  const contentHasErrors = contentData
    ? [
        validateClinicName(contentData.name),
        validateDoctorName(contentData.doctor_name),
        validateDoctorTitle(contentData.doctor_title),
        validateCategory(contentData.category),
        validateArea(contentData.area),
        validateAddress(contentData.address),
        validateBio(contentData.doctor_bio),
        validateClinicPhone(phoneDigits),
        validateWhatsapp(whatsappDigits),
        validateMapsLink(contentData.google_maps_url),
        validateMapEmbed(contentData.google_maps_embed),
      ].some(Boolean)
    : false;

  // After a blocked Save, scroll to the first field with a red line
  useEffect(() => {
    if (contentAttempt === 0) return;
    const el = document.querySelector(
      '[data-testid="content-form"] [aria-invalid="true"]',
    );
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus({ preventScroll: true });
    }
  }, [contentAttempt]);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [newTreatment, setNewTreatment] = useState({
    name: "",
    slug: "",
    category: "",
    short_description: "",
    full_description: "",
    image_url: "",
    duration: "30 mins",
    is_featured: true,
    highlights: [""],
    faqs: [{ q: "", a: "" }],
  });
  const [treatmentFile, setTreatmentFile] = useState(null);
  const [savingTreatment, setSavingTreatment] = useState(false);
  const [treatSubmitted, setTreatSubmitted] = useState(false);
  const [treatAttempt, setTreatAttempt] = useState(0);
  const [treatOpen, setTreatOpen] = useState("basics");
  const [catTouched, setCatTouched] = useState(false);
  const [photoTouched, setPhotoTouched] = useState(false);
  const [rowSeen, setRowSeen] = useState({});
  const [treatPanelOpen, setTreatPanelOpen] = useState(false);
  const [treatSearch, setTreatSearch] = useState("");
  const [treatCat, setTreatCat] = useState("All");
  const [newCatMode, setNewCatMode] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const treatmentFormRef = useRef(null);
  const testimonialFormRef = useRef(null);

  // Gallery
  const [galleryList, setGalleryList] = useState([]);
    const [newGalleryItem, setNewGalleryItem] = useState({ title: '', category: 'Clinic Interior', image_url: '', description: '', order: '' });

  // Testimonials
  const [testimonialsList, setTestimonialsList] = useState([]);
  const [newTestimonial, setNewTestimonial] = useState({
    author_name: "",
    rating: 5,
    review_text: "",
    treatment_tag: "General Care",
  });
  const [editingTestimonialId, setEditingTestimonialId] = useState(null);

  // Enquiries
  const [enquiries, setEnquiries] = useState([]);

  // Notifications
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const showSuccess = (msg) => {
    setActionSuccess(msg);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => setActionSuccess(""), 3000);
  };

  const showError = (msg) => {
    setActionError(msg);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => setActionError(""), 4000);
  };

  // Auth Guard
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/admin/login");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    document.body.style.overflow = mobileTabMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileTabMenuOpen]);

  // Load Initial Data
  const loadDashboardData = async () => {
    try {
      const [
        statsRes,
        appRes,
        schedRes,
        contRes,
        treatRes,
        galRes,
        testRes,
        enqRes,
      ] = await Promise.all([
        axios.get(`${API}/admin/dashboard-stats`),
        axios.get(`${API}/admin/appointments`),
        axios.get(`${API}/admin/schedule`),
        axios.get(`${API}/admin/content`),
        axios.get(`${API}/treatments`),
        axios.get(`${API}/gallery`),
        axios.get(`${API}/testimonials`),
        axios.get(`${API}/admin/enquiries`),
      ]);
      if (statsRes.data) setStats(statsRes.data);
      if (appRes.data) setAppointments(appRes.data);
      if (schedRes.data) {
        const sd = withDayHours(schedRes.data);
        setScheduleData(sd);
        // Decided once, when the page first loads, so the layout never jumps while you edit
        setSameHours((prev) =>
          prev === null ? allDaysSame(sd.day_hours) : prev,
        );
      }
      if (contRes.data) {
        setContentData(contRes.data);
        setPhoneDigits(extractTenDigits(contRes.data.phone));
        setWhatsappDigits(extractTenDigits(contRes.data.whatsapp));
      }
      if (treatRes.data) setTreatmentsList(treatRes.data);
      if (galRes.data) setGalleryList(galRes.data);
      if (testRes.data) setTestimonialsList(testRes.data);
      if (enqRes.data) setEnquiries(enqRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  // Handle Appointment Status Change
  const updateStatus = async (appId, newStatus) => {
    try {
      await axios.patch(`${API}/admin/appointments/${appId}/status`, {
        status: newStatus,
        admin_notes: adminNotes || undefined,
      });
      showSuccess(`Appointment updated to ${newStatus}`);
      loadDashboardData();
      if (selectedAppointment && selectedAppointment.id === appId) {
        setSelectedAppointment(null);
      }
    } catch (err) {
      showError(err.response?.data?.detail || "Failed to update status");
    }
  };

  // Handle Reschedule
  const handleReschedule = async (appId) => {
    if (!rescheduleDate || !rescheduleTime) {
      showError("Please pick both a new date and time");
      return;
    }
    try {
      await axios.patch(`${API}/admin/appointments/${appId}/status`, {
        status: "RESCHEDULED",
        appointment_date: rescheduleDate,
        appointment_time: rescheduleTime,
        admin_notes: adminNotes || undefined,
      });
      showSuccess(
        `Appointment rescheduled to ${rescheduleDate} at ${rescheduleTime}`,
      );
      setSelectedAppointment(null);
      loadDashboardData();
    } catch (err) {
      showError(err.response?.data?.detail || "Failed to reschedule");
    }
  };

  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const askConfirm = (opts) => setConfirmState(opts);
  const runConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
    } finally {
      setConfirmBusy(false);
      setConfirmState(null);
    }
  };
  
  // Delete Appointment
    const handleDeleteAppointment = (app) =>
    askConfirm({
      title: `Delete the request from ${app.patient_name}?`,
      message: `Reference ${app.reference_id}. The appointment request will be removed for good.`,
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/admin/appointments/${app.id}`);
          showSuccess('Appointment removed');
          loadDashboardData();
        } catch (err) {
          showError('Failed to delete');
        }
      },
    });

  const DEFAULT_DAY_HOURS = {
    opening_time: "10:00 AM",
    closing_time: "08:00 PM",
    break_periods: [],
  };

  const updateDay = (day, patch) =>
    setScheduleData((prev) => ({
      ...prev,
      day_hours: {
        ...prev.day_hours,
        [day]: { ...prev.day_hours[day], ...patch },
      },
    }));

  // Opening a day copies the hours of the first open day, so it starts with sensible times
  const toggleDay = (day) =>
    setScheduleData((prev) => {
      const dh = { ...(prev.day_hours || {}) };
      if (dh[day]) {
        delete dh[day];
      } else {
        const template = dh[DAY_NAMES.find((d) => dh[d])] || DEFAULT_DAY_HOURS;
        dh[day] = {
          ...template,
          break_periods: (template.break_periods || []).map((b) => ({ ...b })),
        };
      }
      return { ...prev, day_hours: dh };
    });

  const copyDayToAll = (day) =>
    setScheduleData((prev) => {
      const src = prev.day_hours[day];
      const dh = {};
      DAY_NAMES.forEach((d) => {
        if (prev.day_hours[d]) {
          dh[d] = {
            ...src,
            break_periods: (src.break_periods || []).map((b) => ({ ...b })),
          };
        }
      });
      return { ...prev, day_hours: dh };
    });

  // Save Schedule Settings
  const [scheduleSubmitError, setScheduleSubmitError] = useState("");
  const [scheduleAttempt, setScheduleAttempt] = useState(0);
  const scheduleErrors = validateScheduleForm(scheduleData);
  const firstOpenDay = scheduleData
    ? DAY_NAMES.find((d) => scheduleData.day_hours?.[d])
    : undefined;
  const commonHours = firstOpenDay
    ? scheduleData.day_hours[firstOpenDay]
    : null;
  const commonErr = firstOpenDay
    ? scheduleErrors.perDay?.[firstOpenDay] || {}
    : {};
  const same = sameHours === true;

  // "Same hours every day": an edit applies to every open day
  const applyCommon = (patch) =>
    setScheduleData((prev) => {
      const dh = {};
      DAY_NAMES.forEach((d) => {
        if (prev.day_hours?.[d]) dh[d] = { ...prev.day_hours[d], ...patch };
      });
      return { ...prev, day_hours: dh };
    });

  const switchSameHours = () => {
    if (same) {
      setSameHours(false);
      setConfirmSame(false);
    } else if (allDaysSame(scheduleData.day_hours)) {
      setSameHours(true);
    } else {
      setConfirmSame(true); // the days differ, so ask before overwriting them
    }
  };

  const confirmUseSame = () => {
    if (firstOpenDay) copyDayToAll(firstOpenDay);
    setSameHours(true);
    setConfirmSame(false);
  };

  const renderHourSelects = (h, err, apply, idPrefix) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-[#374151]">
          Opening Time
        </label>
        <select
          value={h.opening_time}
          onChange={(e) => apply({ opening_time: e.target.value })}
          className={selectClass(false, "w-full")}
        >
          {optionsWith(h.opening_time).map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-[#374151]">
          Closing Time
        </label>
        <select
          value={h.closing_time}
          onChange={(e) => apply({ closing_time: e.target.value })}
          aria-invalid={err.closing ? "true" : "false"}
          className={selectClass(!!err.closing, "w-full")}
        >
          {optionsWith(h.closing_time).map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <FieldError id={`${idPrefix}-closing-error`} message={err.closing} />
      </div>
    </div>
  );

  const renderBreakControls = (h, err, apply, idPrefix) => {
    const hasBreak = (h.break_periods || []).length > 0;
    const bp = hasBreak ? h.break_periods[0] : null;
    return (
      <>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#374151]">
            <input
              type="checkbox"
              checked={hasBreak}
              onChange={(e) =>
                apply({
                  break_periods: e.target.checked
                    ? [{ start: "01:30 PM", end: "02:30 PM" }]
                    : [],
                })
              }
            />
            Midday break
          </label>
          {hasBreak && (
            <>
              <select
                value={bp.start}
                onChange={(e) =>
                  apply({
                    break_periods: [{ start: e.target.value, end: bp.end }],
                  })
                }
                className={selectClass(!!err.breakTime)}
              >
                {optionsWith(bp.start).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <span className="text-xs text-[#6B7280]">to</span>
              <select
                value={bp.end}
                onChange={(e) =>
                  apply({
                    break_periods: [{ start: bp.start, end: e.target.value }],
                  })
                }
                className={selectClass(!!err.breakTime)}
              >
                {optionsWith(bp.end).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <FieldError id={`${idPrefix}-break-error`} message={err.breakTime} />
      </>
    );
  };

  // A new edit clears any old server message
  useEffect(() => {
    setScheduleSubmitError("");
  }, [scheduleData]);

  // After a blocked Save, scroll to the first red line
  useEffect(() => {
    if (scheduleAttempt === 0) return;
    const el = document.querySelector(
      '[data-testid="schedule-form"] [role="alert"]',
    );
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [scheduleAttempt]);

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (scheduleHasErrors(scheduleErrors)) {
      if (!same) {
        const badDay = DAY_NAMES.find((d) => scheduleErrors.perDay?.[d]);
        if (badDay) setOpenDay(badDay);
      }
      setScheduleAttempt((a) => a + 1);
      return;
    }
    setSavingSchedule(true);
    try {
      await axios.put(`${API}/admin/schedule`, scheduleData);
      showSuccess(
        "Schedule configuration saved! Public booking slots updated.",
      );
      refreshClinicData();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setScheduleSubmitError(
        typeof detail === "string" && detail
          ? detail
          : "Failed to update schedule. Please try again.",
      );
    } finally {
      setSavingSchedule(false);
    }
  };

  // Save Content Settings
  const handleSaveContent = async (e) => {
    e.preventDefault();
    if (contentHasErrors) {
      setContentSubmitted(true);
      setContentAttempt((a) => a + 1);
      return;
    }
    if ((contentData.social_links || []).some((l) => socialRowError(l))) {
      setSocialShowAll(true);
      setSocialAttempt((a) => a + 1);
      showError(
        "Please fix the social link marked in red, or remove that row.",
      );
      return;
    }
    setSavingContent(true);
    try {
      const payload = {
        ...contentData,
        phone: `+91 ${phoneDigits}`,
        whatsapp: `91${whatsappDigits}`,
      };
      await axios.put(`${API}/admin/content`, payload);
      setContentData(payload);
      showSuccess("Clinic content updated successfully!");
      setSocialShowAll(false);
      setSocialSeen({});
      setContentSubmitted(false);
      refreshClinicData();
    } catch (err) {
      const detail = err.response?.data?.detail;
      showError(
        typeof detail === "string" && detail
          ? detail
          : "Failed to update clinic content",
      );
    } finally {
      setSavingContent(false);
    }
  };

  // --- Treatments CMS ---
  const slugify = (text) =>
    text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

  const TREATMENT_CATEGORIES = [
    "Preventive & Diagnostic",
    "Restorative & General Dentistry",
    "Cosmetic & Smile Enhancement",
    "Orthodontics & Aligners",
    "Advanced & Surgical Care",
    "Paediatric (Kids) Dentistry",
  ];

  const formatDurationLabel = (mins) => {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    if (hrs === 0) return `${mins} mins`;
    if (rem === 0) return hrs === 1 ? "1 hour" : `${hrs} hours`;
    return `${hrs} hr ${rem} mins`;
  };
  const DURATION_OPTIONS = Array.from({ length: 12 }, (_, i) => (i + 1) * 15) // 15 to 180
    .map((mins) => formatDurationLabel(mins));
  const SLOT_DURATION_OPTIONS = Array.from(
    { length: 12 },
    (_, i) => (i + 1) * 15,
  ) // 15 to 180
    .map((mins) => ({ minutes: mins, label: formatDurationLabel(mins) }));

  // 15-minute-step clock options across the full day, formatted exactly as the backend expects (e.g. "10:00 AM")
  const TIME_OPTIONS = Array.from({ length: 96 }, (_, i) => {
    const totalMinutes = i * 15;
    const hour24 = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;
    const period = hour24 >= 12 ? "PM" : "AM";
    let hour12 = hour24 % 12;
    if (hour12 === 0) hour12 = 12;
    return `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;
  });

  // Opening, closing and break times are offered every 30 minutes
  const HALF_HOUR_OPTIONS = TIME_OPTIONS.filter((_, i) => i % 2 === 0);
  // A saved time that isn't on the 30-minute list still shows, so nothing silently changes
  const optionsWith = (current) =>
    current && !HALF_HOUR_OPTIONS.includes(current)
      ? [current, ...HALF_HOUR_OPTIONS]
      : HALF_HOUR_OPTIONS;

  const handleTreatmentNameChange = (value) => {
    setNewTreatment((prev) => ({
      ...prev,
      name: value,
      slug: slugManuallyEdited ? prev.slug : slugify(value),
    }));
  };

  const handleHighlightChange = (idx, value) => {
    setNewTreatment((prev) => {
      const updated = [...prev.highlights];
      updated[idx] = value;
      return { ...prev, highlights: updated };
    });
  };
  const addHighlightRow = () => {
    setNewTreatment((prev) => ({
      ...prev,
      highlights: [...prev.highlights, ""],
    }));
  };
  const removeHighlightRow = (idx) => {
    setNewTreatment((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((_, i) => i !== idx),
    }));
  };

  const handleFaqChange = (idx, field, value) => {
    setNewTreatment((prev) => {
      const updated = [...prev.faqs];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, faqs: updated };
    });
  };
  const addFaqRow = () => {
    setNewTreatment((prev) => ({
      ...prev,
      faqs: [...prev.faqs, { q: "", a: "" }],
    }));
  };
  const removeFaqRow = (idx) => {
    setNewTreatment((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, i) => i !== idx),
    }));
  };

  const resetTreatmentForm = () => {
    setNewTreatment({
      name: "",
      slug: "",
      category: "",
      short_description: "",
      full_description: "",
      image_url: "",
      duration: "30 mins",
      is_featured: true,
      highlights: [""],
      faqs: [{ q: "", a: "" }],
    });
    setTreatmentFile(null);
    setSlugManuallyEdited(false);
    setTreatSubmitted(false);
    setCatTouched(false);
    setPhotoTouched(false);
    setRowSeen({});
    setTreatOpen("basics");
    setNewCatMode(false);
    setNewCatName("");
  };

  const usedCategories = categoriesFrom(treatmentsList);
  const categoryOptions = [
    ...CATEGORY_ORDER,
    ...usedCategories.filter((c) => !CATEGORY_ORDER.includes(c)),
  ];
  const visibleTreatments = treatmentsList.filter((t) => {
    const q = treatSearch.trim().toLowerCase();
    const matchesCat = treatCat === "All" || t.category === treatCat;
    const matchesText =
      !q ||
      [t.name, t.short_description, t.category].some((x) =>
        String(x || "")
          .toLowerCase()
          .includes(q),
      );
    return matchesCat && matchesText;
  });

  const treatErrors = validateTreatmentForm(newTreatment, {
    editing: !!editingTreatment,
    file: treatmentFile,
    slugTaken: treatmentsList.some(
      (t) => t.slug === newTreatment.slug && t.id !== editingTreatment,
    ),
  });

  // After a blocked Save: open the first section with a problem and scroll to it
  useEffect(() => {
    if (treatAttempt === 0) return;
    const el = document.querySelector(
      '[data-testid="treatment-form"] [aria-invalid="true"]',
    );
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus({ preventScroll: true });
    }
  }, [treatAttempt]);

  const handleSaveTreatment = async (e) => {
    e.preventDefault();
    if (treatErrors.hasErrors) {
      setTreatSubmitted(true);
      setTreatOpen(treatErrors.firstSection);
      setTreatAttempt((a) => a + 1);
      return;
    }
    setSavingTreatment(true);
    try {
      let imageUrl = newTreatment.image_url;

      if (treatmentFile) {
        const formData = new FormData();
        formData.append("file", treatmentFile);
        const uploadRes = await axios.post(`${API}/admin/upload`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        imageUrl = uploadRes.data.url;
      }

      const payload = {
        ...newTreatment,
        image_url: imageUrl,
        highlights: newTreatment.highlights
          .map((h) => h.trim())
          .filter(Boolean),
        faqs: newTreatment.faqs
          .map((f) => ({ q: f.q.trim(), a: f.a.trim() }))
          .filter((f) => f.q && f.a),
      };

      if (editingTreatment) {
        await axios.put(`${API}/admin/treatments/${editingTreatment}`, payload);
        showSuccess("Treatment updated");
      } else {
        await axios.post(`${API}/admin/treatments`, payload);
        showSuccess("Treatment added");
      }

      resetTreatmentForm();
      setEditingTreatment(null);
      setTreatPanelOpen(false);
      loadDashboardData();
    } catch (err) {
      showError(err.response?.data?.detail || "Failed to save treatment");
    } finally {
      setSavingTreatment(false);
    }
  };

  const handleEditTreatmentClick = (t) => {
    setEditingTreatment(t.id);
    setNewTreatment({
      name: t.name,
      slug: t.slug,
      category: t.category,
      short_description: t.short_description,
      full_description: t.full_description,
      image_url: t.image_url,
      duration: t.duration || "30 mins",
      is_featured: t.is_featured !== undefined ? t.is_featured : true,
      highlights: t.highlights && t.highlights.length ? t.highlights : [""],
      faqs: t.faqs && t.faqs.length ? t.faqs : [{ q: "", a: "" }],
    });
    setTreatmentFile(null);
    setSlugManuallyEdited(true);
    setTreatSubmitted(false);
    setCatTouched(false);
    setPhotoTouched(false);
    setRowSeen({});
    setTreatOpen("basics");
    setNewCatMode(false);
    setNewCatName("");
    setTreatPanelOpen(true);
  };

  const handleCancelEditTreatment = () => {
    setEditingTreatment(null);
    resetTreatmentForm();
    setTreatPanelOpen(false);
  };

  const openAddTreatment = () => {
    setEditingTreatment(null);
    resetTreatmentForm();
    setTreatPanelOpen(true);
  };

    const handleDeleteTreatment = (t) =>
    askConfirm({
      title: `Delete “${t.name}”?`,
      message: 'It will disappear from the public site. This cannot be undone.',
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/admin/treatments/${t.id}`);
          showSuccess('Treatment deleted');
          loadDashboardData();
        } catch (err) {
          showError('Failed to delete treatment');
        }
      },
    });

  // Upload gallery photo file, then save/update the gallery item with the returned URL
  const [galleryFile, setGalleryFile] = useState(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [editingGalleryId, setEditingGalleryId] = useState(null);
  const galleryFormRef = useRef(null);
  const [galleryPanelOpen, setGalleryPanelOpen] = useState(false);
  const [gallerySubmitted, setGallerySubmitted] = useState(false);
  const [galleryAttempt, setGalleryAttempt] = useState(0);
  const [galleryPhotoTouched, setGalleryPhotoTouched] = useState(false);

    const galleryErrors = validateGalleryForm(newGalleryItem, { editing: !!editingGalleryId, file: galleryFile });

  // After a blocked Save, scroll to the first field with a red line
  useEffect(() => {
    if (galleryAttempt === 0) return;
    const el = document.querySelector('[data-testid="gallery-form"] [aria-invalid="true"]');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
    }
  }, [galleryAttempt]);

  const nextGalleryOrder = () => Math.max(0, ...galleryList.map((g) => Number(g.order) || 0)) + 1;

  const openAddGallery = () => {
    setEditingGalleryId(null);
    setNewGalleryItem({ title: '', category: 'Clinic Interior', image_url: '', description: '', order: String(nextGalleryOrder()) });
    setGalleryFile(null);
    setGallerySubmitted(false);
    setGalleryPhotoTouched(false);
    setGalleryPanelOpen(true);
  };
  
  const handleAddGallery = async (e) => {
    e.preventDefault();
        if (galleryErrors.hasErrors) {
      setGallerySubmitted(true);
      setGalleryAttempt((a) => a + 1);
      return;
    }
    setUploadingGallery(true);
    try {
      let imageUrl = newGalleryItem.image_url;

      if (galleryFile) {
        const formData = new FormData();
        formData.append("file", galleryFile);
        const uploadRes = await axios.post(`${API}/admin/upload`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        imageUrl = uploadRes.data.url;
      }

      const galleryPayload = { ...newGalleryItem, image_url: imageUrl, order: parseInt(newGalleryItem.order, 10) };
      if (editingGalleryId) {
        await axios.put(`${API}/admin/gallery/${editingGalleryId}`, galleryPayload);
        showSuccess('Photo updated');
      } else {
        await axios.post(`${API}/admin/gallery`, galleryPayload);
        showSuccess('Photo added to gallery');
      }

      setNewGalleryItem({ title: '', category: 'Clinic Interior', image_url: '', description: '', order: '' });
      setGalleryFile(null);
      setEditingGalleryId(null);
      setGalleryPanelOpen(false);
      setGallerySubmitted(false);
      setGalleryPhotoTouched(false);
      loadDashboardData();
    } catch (err) {
      showError(err.response?.data?.detail || "Failed to save gallery photo");
    } finally {
      setUploadingGallery(false);
    }
  };

  // Start Editing a Gallery Photo
  const handleEditGalleryClick = (item) => {
    setEditingGalleryId(item.id);
    setNewGalleryItem({
      title: item.title,
      category: item.category,
      image_url: item.image_url,
      description: item.description || "",
    });
    setGalleryFile(null);
    setTimeout(() => {
      galleryFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
  };

  // Cancel Editing a Gallery Photo
  const handleCancelEditGallery = () => {
    setEditingGalleryId(null);
    setNewGalleryItem({
      title: "",
      category: "Clinic Interior",
      image_url: "",
      description: "",
    });
    setGalleryFile(null);
  };

  // Delete Gallery Item
    const handleDeleteGallery = (item) =>
    askConfirm({
      title: `Delete the photo “${item.title}”?`,
      message: 'It will disappear from the public gallery. This cannot be undone.',
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/admin/gallery/${item.id}`);
          showSuccess('Photo deleted');
          loadDashboardData();
        } catch (err) {
          showError('Failed to delete photo');
        }
      },
    });

  // Add Testimonial
  // Add or Update Testimonial
  const handleAddTestimonial = async (e) => {
    e.preventDefault();
    if (
      !newTestimonial.author_name.trim() ||
      !newTestimonial.review_text.trim()
    )
      return;
    try {
      if (editingTestimonialId) {
        await axios.put(
          `${API}/admin/testimonials/${editingTestimonialId}`,
          newTestimonial,
        );
        showSuccess("Review updated");
      } else {
        await axios.post(`${API}/admin/testimonials`, newTestimonial);
        showSuccess("Review added");
      }
      setNewTestimonial({
        author_name: "",
        rating: 5,
        review_text: "",
        treatment_tag: "General Care",
      });
      setEditingTestimonialId(null);
      loadDashboardData();
      refreshClinicData();
    } catch (err) {
      showError(
        editingTestimonialId
          ? "Failed to update review"
          : "Failed to add review",
      );
    }
  };

  // Start Editing a Testimonial
  const handleEditTestimonialClick = (t) => {
    setEditingTestimonialId(t.id);
    setNewTestimonial({
      author_name: t.author_name,
      rating: t.rating,
      review_text: t.review_text,
      treatment_tag: t.treatment_tag,
    });
    setTimeout(() => {
      testimonialFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
  };

  // Cancel Editing
  const handleCancelEditTestimonial = () => {
    setEditingTestimonialId(null);
    setNewTestimonial({
      author_name: "",
      rating: 5,
      review_text: "",
      treatment_tag: "General Care",
    });
  };

  // Delete Testimonial
    const handleDeleteTestimonial = (t) =>
    askConfirm({
      title: `Delete the review from ${t.author_name}?`,
      message: 'It will disappear from the public site. This cannot be undone.',
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/admin/testimonials/${t.id}`);
          showSuccess('Review removed');
          loadDashboardData();
          refreshClinicData();
        } catch (err) {
          showError('Failed to remove review');
        }
      },
    });

  // Mark Enquiry as Contacted
  const handleMarkEnquiryContacted = async (id) => {
    try {
      await axios.patch(`${API}/admin/enquiries/${id}/status`, {
        status: "CONTACTED",
      });
      showSuccess("Enquiry marked as contacted");
      loadDashboardData();
    } catch (err) {
      showError("Failed to update enquiry");
    }
  };

  // Delete Enquiry
    const handleDeleteEnquiry = (enq) =>
    askConfirm({
      title: `Delete the enquiry from ${enq.name}?`,
      message: 'The enquiry will be removed for good.',
      onConfirm: async () => {
        try {
          await axios.delete(`${API}/admin/enquiries/${enq.id}`);
          showSuccess('Enquiry deleted');
          loadDashboardData();
        } catch (err) {
          showError('Failed to delete enquiry');
        }
      },
    });

  // WhatsApp helpers — click-to-chat with pre-filled patient notification
  const clinicName = clinicInfo?.name || "Your Dental Clinic";
  const clinicPhoneDisplay = clinicInfo?.phone || "+00 00000 00000";

  const sanitizePhone = (phone) => {
    if (!phone) return "";
    let digits = String(phone).replace(/\D/g, "");
    // If Indian local (10 digits or starts with 0), prefix 91
    if (digits.length === 10) digits = "91" + digits;
    else if (digits.startsWith("0") && digits.length === 11)
      digits = "91" + digits.slice(1);
    return digits;
  };

  const buildWhatsAppUrl = (patientPhone, message) => {
    const num = sanitizePhone(patientPhone);
    return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
  };

  const waMessageForStatus = (app, kind) => {
    const name = app.patient_name;
    const ref = app.reference_id;
    const treatment = app.treatment;
    const date = app.appointment_date;
    const time = app.appointment_time;
    switch (kind) {
      case "RECEIVED":
        return `Hello ${name}, this is ${clinicName}. We've received your appointment request for ${treatment} on ${date} at ${time}. Reference: ${ref}. Our team will confirm your slot shortly. Thank you.`;
      case "CONFIRMED":
        return `Hello ${name}, your appointment at ${clinicName} for ${treatment} on ${date} at ${time} is CONFIRMED. Reference: ${ref}. Please arrive 10 minutes early. See you soon!`;
      case "RESCHEDULED":
        return `Hello ${name}, your appointment at ${clinicName} (Ref: ${ref}) for ${treatment} has been RESCHEDULED to ${date} at ${time}. Reply to confirm. Thank you.`;
      case "CANCELLED":
        return `Hello ${name}, we're sorry to inform you that your appointment at ${clinicName} for ${treatment} on ${date} at ${time} (Ref: ${ref}) has been cancelled. Please call ${clinicPhoneDisplay} to reschedule.`;
      default:
        return `Hello ${name}, this is a message from ${clinicName} regarding your appointment (Ref: ${ref}).`;
    }
  };

  const openWhatsAppForAppointment = (app, kind) => {
    const url = buildWhatsAppUrl(app.phone, waMessageForStatus(app, kind));
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Filtered Appointments
  const filteredAppointments = appointments.filter((app) => {
    const matchStatus = statusFilter === "ALL" || app.status === statusFilter;
    const matchDate = !dateFilter || app.appointment_date === dateFilter;
    const matchSearch =
      !searchFilter ||
      app.patient_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      app.phone.includes(searchFilter) ||
      app.reference_id.toLowerCase().includes(searchFilter.toLowerCase()) ||
      app.treatment.toLowerCase().includes(searchFilter.toLowerCase());
    return matchStatus && matchDate && matchSearch;
  });

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#4A6B5D] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#F5F3ED] text-[#1F2937]"
      data-testid="admin-dashboard-container"
    >
      {/* Top Admin Header Bar */}
      <header className="bg-white border-b border-[#E8E4DA] sticky top-0 z-30 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#4A6B5D] text-white flex items-center justify-center font-serif text-lg font-bold">
            TR
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold text-[#1F2937]">
              Clinic Administration
            </h1>
            <p className="text-[11px] text-[#6B7280]">
              {clinicInfo?.name || "Your Dental Clinic"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/"
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A6B5D] bg-[#E8EFEA] hover:bg-[#D7E6DD] px-3 py-1.5 rounded-lg transition-all"
          >
            <span>Live Public Site</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>

          <button
            onClick={logout}
            data-testid="admin-logout-btn"
            className="flex items-center gap-1.5 text-xs font-bold text-[#991B1B] hover:bg-[#FEE2E2] px-3 py-1.5 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Main Admin Workspace */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Toast notifications */}
        {actionSuccess && (
          <div
            className="p-3.5 rounded-xl bg-[#D1FAE5] border border-[#A7F3D0] text-[#065F46] text-xs font-bold flex items-center gap-2"
            data-testid="admin-success-toast"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div
            className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-bold flex items-center gap-2"
            data-testid="admin-error-toast"
          >
            <AlertCircle className="w-4 h-4" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Tab Navigation */}
        {(() => {
          const adminTabs = [
            {
              id: "overview",
              label: "Overview & Stats",
              icon: LayoutDashboard,
            },
            {
              id: "appointments",
              label: `Appointments (${appointments.filter((a) => a.status === "PENDING").length} Pending)`,
              icon: Calendar,
            },
            { id: "schedule", label: "Schedule & Slots", icon: Clock },
            { id: "content", label: "Clinic Information", icon: Edit3 },
            { id: "treatments", label: "Treatments CMS", icon: Settings },
            { id: "gallery", label: "Gallery Photos", icon: ImageIcon },
            { id: "testimonials", label: "Testimonials", icon: MessageSquare },
            {
              id: "enquiries",
              label: `Enquiries (${enquiries.filter((e) => e.status === "NEW").length})`,
              icon: Mail,
            },
          ];
          const activeTabInfo = adminTabs.find((t) => t.id === activeTab);
          const ActiveIcon = activeTabInfo?.icon;

          return (
            <>
              {/* Desktop: horizontal tab row */}
              <div
                className="hidden md:flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none"
                data-testid="admin-tab-nav"
              >
                {adminTabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      data-testid={`admin-tab-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                        activeTab === tab.id
                          ? "bg-[#4A6B5D] text-white shadow-sm"
                          : "bg-white border border-[#E8E4DA] text-[#4B5563] hover:bg-[#EFECE4]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mobile: button showing current section, opens a side drawer to switch */}
              <button
                type="button"
                data-testid="admin-tab-menu-toggle"
                onClick={() => setMobileTabMenuOpen(true)}
                className="md:hidden w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-white border border-[#E8E4DA] text-[#1F2937] shadow-sm"
              >
                <span className="flex items-center gap-2">
                  {ActiveIcon && (
                    <ActiveIcon className="w-4 h-4 text-[#4A6B5D]" />
                  )}
                  <span>{activeTabInfo?.label}</span>
                </span>
                <Menu className="w-4 h-4 text-[#4B5563]" />
              </button>

              {mobileTabMenuOpen && createPortal(
                <>
                  {/* Backdrop overlay */}
                  <div
                    data-testid="admin-tab-menu-backdrop"
                    className="fixed inset-0 z-40 bg-black/40 md:hidden animate-in fade-in duration-200"
                    onClick={() => setMobileTabMenuOpen(false)}
                    aria-hidden="true"
                  />

                  {/* Side panel */}
                  <div
                    data-testid="admin-tab-menu-drawer"
                    className="fixed top-0 right-0 z-50 h-full w-[82%] max-w-sm bg-[#FAF8F4] border-l border-[#E8E4DA] shadow-2xl md:hidden animate-in slide-in-from-right duration-300 flex flex-col"
                  >
                    <div className="flex items-center justify-between px-5 h-20 border-b border-[#E8E4DA] flex-shrink-0">
                      <span className="font-serif text-lg font-semibold text-[#1F2937]">
                        Admin Sections
                      </span>
                      <button
                        type="button"
                        data-testid="admin-tab-menu-close"
                        onClick={() => setMobileTabMenuOpen(false)}
                        className="p-2 rounded-lg text-[#374151] hover:bg-[#EFECE4] transition-colors"
                        aria-label="Close menu"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-2">
                      {adminTabs.map((tab) => {
                        const Icon = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            data-testid={`admin-tab-mobile-${tab.id}`}
                            onClick={() => {
                              setActiveTab(tab.id);
                              setMobileTabMenuOpen(false);
                            }}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-left transition-all ${
                              activeTab === tab.id
                                ? "bg-[#4A6B5D] text-white shadow-sm"
                                : "bg-white border border-[#E8E4DA] text-[#4B5563] hover:bg-[#EFECE4]"
                            }`}
                          >
                            <Icon className="w-4 h-4 flex-shrink-0" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>,
                document.body
              )}
            </>
          );
        })()}

        {/* TAB 1: OVERVIEW & STATS */}
        {activeTab === "overview" && (
          <div className="space-y-6" data-testid="admin-overview-tab">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm space-y-1">
                <span className="text-xs text-[#6B7280]">Pending Requests</span>
                <p
                  className="font-serif text-3xl font-bold text-[#D97706]"
                  data-testid="stat-pending"
                >
                  {stats?.pending_count || 0}
                </p>
                <span className="text-[11px] text-[#92400E] font-medium">
                  Awaiting Confirmation
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm space-y-1">
                <span className="text-xs text-[#6B7280]">Confirmed Visits</span>
                <p
                  className="font-serif text-3xl font-bold text-[#059669]"
                  data-testid="stat-confirmed"
                >
                  {stats?.confirmed_count || 0}
                </p>
                <span className="text-[11px] text-[#065F46] font-medium">
                  Scheduled
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm space-y-1">
                <span className="text-xs text-[#6B7280]">
                  Total Appointments
                </span>
                <p
                  className="font-serif text-3xl font-bold text-[#1F2937]"
                  data-testid="stat-total"
                >
                  {stats?.total_appointments || 0}
                </p>
                <span className="text-[11px] text-[#6B7280] font-medium">
                  All Time
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm space-y-1">
                <span className="text-xs text-[#6B7280]">New Enquiries</span>
                <p
                  className="font-serif text-3xl font-bold text-[#2563EB]"
                  data-testid="stat-enquiries"
                >
                  {stats?.new_enquiries || 0}
                </p>
                <span className="text-[11px] text-[#1E40AF] font-medium">
                  Contact Form Submissions
                </span>
              </div>
            </div>

            {/* Quick Action Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-[#1F2937]">
                    Recent Appointment Requests
                  </h3>
                  <button
                    onClick={() => setActiveTab("appointments")}
                    className="text-xs font-bold text-[#4A6B5D] hover:underline"
                  >
                    View All →
                  </button>
                </div>
                <div className="space-y-2">
                  {appointments.slice(0, 4).map((app) => (
                    <div
                      key={app.id}
                      className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E8E4DA] flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#1F2937]">
                          {app.patient_name} ({app.treatment})
                        </p>
                        <p className="text-[#6B7280]">
                          {app.appointment_date} at {app.appointment_time} •{" "}
                          {app.phone}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                          app.status === "CONFIRMED"
                            ? "bg-[#D1FAE5] text-[#065F46]"
                            : app.status === "CANCELLED"
                              ? "bg-[#FEE2E2] text-[#991B1B]"
                              : "bg-[#FEF3C7] text-[#92400E]"
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-[#1F2937]">
                    Clinic Info Summary
                  </h3>
                  <button
                    onClick={() => setActiveTab("content")}
                    className="text-xs font-bold text-[#4A6B5D] hover:underline"
                  >
                    Edit Info →
                  </button>
                </div>
                <div className="space-y-2 text-xs text-[#4B5563]">
                  <p>
                    <strong className="text-[#1F2937]">Clinic:</strong>{" "}
                    {clinicInfo?.name || "Your Dental Clinic"}
                  </p>
                  <p>
                    <strong className="text-[#1F2937]">Address:</strong>{" "}
                    {clinicInfo?.address || "[Clinic Address]"}
                  </p>
                  <p>
                    <strong className="text-[#1F2937]">Phone:</strong>{" "}
                    {clinicInfo?.phone || "+00 00000 00000"}
                  </p>
                  <p>
                    <strong className="text-[#1F2937]">Hours:</strong> Monday –
                    Saturday (10:00 AM – 08:00 PM)
                  </p>
                  <p>
                    <strong className="text-[#1F2937]">Google Rating:</strong>{" "}
                    {clinicInfo?.rating || 5.0} ★ (
                    {clinicInfo?.review_count ?? 24} Reviews)
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: APPOINTMENTS MANAGER */}
        {activeTab === "appointments" && (
          <div className="space-y-6" data-testid="admin-appointments-tab">
            {/* Search and Filters Bar */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  "ALL",
                  "PENDING",
                  "CONFIRMED",
                  "COMPLETED",
                  "CANCELLED",
                  "RESCHEDULED",
                ].map((st) => (
                  <button
                    key={st}
                    data-testid={`filter-status-${st.toLowerCase()}`}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      statusFilter === st
                        ? "bg-[#4A6B5D] text-white shadow-sm"
                        : "bg-[#FAF8F4] text-[#4B5563] hover:bg-[#EFECE4]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="date"
                  data-testid="admin-date-filter"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="bg-[#FAF8F4] border border-[#D5CFBF] p-2 rounded-xl text-xs font-semibold text-[#1F2937] outline-none"
                />

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    data-testid="admin-appointment-search"
                    placeholder="Search name, phone, ref..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="bg-[#FAF8F4] border border-[#D5CFBF] pl-8 pr-3 py-2 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#4A6B5D]"
                  />
                </div>
              </div>
            </div>

            {/* Appointments List Table / Cards */}
            <div
              className="bg-white rounded-2xl border border-[#E8E4DA] shadow-sm overflow-hidden"
              data-testid="admin-appointments-table"
            >
              {filteredAppointments.length === 0 ? (
                <div className="p-12 text-center text-xs text-[#6B7280]">
                  No appointments found matching current filters.
                </div>
              ) : (
                <div className="divide-y divide-[#E8E4DA]">
                  {filteredAppointments.map((app) => (
                    <div
                      key={app.id}
                      data-testid={`admin-appointment-row-${app.reference_id}`}
                      className="p-5 hover:bg-[#FAF8F4] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-xs bg-[#E8EFEA] text-[#2F5243] px-2.5 py-0.5 rounded-md">
                            {app.reference_id}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              app.status === "CONFIRMED"
                                ? "bg-[#D1FAE5] text-[#065F46]"
                                : app.status === "COMPLETED"
                                  ? "bg-[#E0E7FF] text-[#3730A3]"
                                  : app.status === "CANCELLED"
                                    ? "bg-[#FEE2E2] text-[#991B1B]"
                                    : app.status === "RESCHEDULED"
                                      ? "bg-[#FEF3C7] text-[#92400E]"
                                      : "bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#F59E0B]"
                            }`}
                          >
                            {app.status}
                          </span>
                          <span className="text-[11px] text-[#6B7280] font-medium uppercase">
                            ({app.patient_type} patient)
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
                          <p>
                            <strong className="text-[#1F2937]">Patient:</strong>{" "}
                            {app.patient_name}
                          </p>
                          <p>
                            <strong className="text-[#1F2937]">Phone:</strong>{" "}
                            <a
                              href={`tel:${app.phone}`}
                              className="text-[#4A6B5D] underline"
                            >
                              {app.phone}
                            </a>
                          </p>
                          <p>
                            <strong className="text-[#1F2937]">
                              Treatment:
                            </strong>{" "}
                            {app.treatment}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B5563]">
                          <span className="flex items-center gap-1 font-semibold text-[#1F2937]">
                            <Calendar className="w-3.5 h-3.5 text-[#4A6B5D]" />
                            {app.appointment_date} at {app.appointment_time}
                          </span>
                          {app.notes && (
                            <span className="italic text-[#6B7280]">
                              Notes: "{app.notes}"
                            </span>
                          )}
                          {app.admin_notes && (
                            <span className="text-[#2F5243] font-semibold bg-[#E8EFEA] px-2 py-0.5 rounded">
                              Admin: {app.admin_notes}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0">
                        {app.status === "PENDING" && (
                          <>
                            <button
                              data-testid={`confirm-btn-${app.reference_id}`}
                              onClick={() => updateStatus(app.id, "CONFIRMED")}
                              className="bg-[#059669] hover:bg-[#047857] text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm"
                            >
                              Confirm Visit
                            </button>
                            <button
                              type="button"
                              data-testid={`wa-received-${app.reference_id}`}
                              onClick={() =>
                                openWhatsAppForAppointment(app, "RECEIVED")
                              }
                              title="Send WhatsApp: request received acknowledgment"
                              className="inline-flex items-center gap-1 bg-[#25D366]/10 hover:bg-[#25D366]/25 text-[#128C7E] border border-[#25D366]/50 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WA: Received</span>
                            </button>
                          </>
                        )}

                        {app.status === "CONFIRMED" && (
                          <>
                            <button
                              data-testid={`complete-btn-${app.reference_id}`}
                              onClick={() => updateStatus(app.id, "COMPLETED")}
                              className="bg-[#3B82F6] hover:bg-[#2563EB] text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                            >
                              Mark Completed
                            </button>
                            <button
                              type="button"
                              data-testid={`wa-confirmed-${app.reference_id}`}
                              onClick={() =>
                                openWhatsAppForAppointment(app, "CONFIRMED")
                              }
                              title="Send WhatsApp: appointment confirmation"
                              className="inline-flex items-center gap-1 bg-[#25D366]/10 hover:bg-[#25D366]/25 text-[#128C7E] border border-[#25D366]/50 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WA: Confirmed</span>
                            </button>
                          </>
                        )}

                        {app.status === "RESCHEDULED" && (
                          <button
                            type="button"
                            data-testid={`wa-rescheduled-${app.reference_id}`}
                            onClick={() =>
                              openWhatsAppForAppointment(app, "RESCHEDULED")
                            }
                            title="Send WhatsApp: reschedule notice"
                            className="inline-flex items-center gap-1 bg-[#25D366]/10 hover:bg-[#25D366]/25 text-[#128C7E] border border-[#25D366]/50 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WA: Reschedule</span>
                          </button>
                        )}

                        <button
                          data-testid={`reschedule-modal-btn-${app.reference_id}`}
                          onClick={() => {
                            setSelectedAppointment(app);
                            setRescheduleDate(app.appointment_date);
                            setRescheduleTime(app.appointment_time);
                          }}
                          className="bg-white border border-[#D5CFBF] hover:bg-[#EFECE4] text-[#1F2937] px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                        >
                          Reschedule / Edit
                        </button>

                        {app.status !== "CANCELLED" && (
                          <>
                            <button
                              data-testid={`cancel-btn-${app.reference_id}`}
                              onClick={() => updateStatus(app.id, "CANCELLED")}
                              className="bg-[#FEE2E2] hover:bg-[#FCA5A5] text-[#991B1B] px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                            >
                              Cancel
                            </button>
                          </>
                        )}

                        {app.status === "CANCELLED" && (
                          <button
                            type="button"
                            data-testid={`wa-cancelled-${app.reference_id}`}
                            onClick={() =>
                              openWhatsAppForAppointment(app, "CANCELLED")
                            }
                            title="Send WhatsApp: cancellation notice"
                            className="inline-flex items-center gap-1 bg-[#25D366]/10 hover:bg-[#25D366]/25 text-[#128C7E] border border-[#25D366]/50 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WA: Cancelled</span>
                          </button>
                        )}

                        <button
                          data-testid={`delete-btn-${app.reference_id}`}
                          onClick={() => handleDeleteAppointment(app)}
                          className="text-[#9CA3AF] hover:text-[#EF4444] p-1.5 transition-colors"
                          title="Delete appointment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reschedule Modal */}
            {selectedAppointment && (
              <Modal
                open
                onClose={() => setSelectedAppointment(null)}
                labelledBy="reschedule-title"
                panelClassName="w-full md:max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl md:rounded-3xl p-5 sm:p-8 shadow-2xl space-y-4"
              >
                  <h3 id="reschedule-title" className="font-serif text-xl font-bold text-[#1F2937]">
                    Reschedule Appointment ({selectedAppointment.reference_id})
                  </h3>
                  <p className="text-xs text-[#6B7280]">
                    Patient: <strong>{selectedAppointment.patient_name}</strong>{" "}
                    • {selectedAppointment.treatment}
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-[#374151]">
                        New Date
                      </label>
                      <input
                        type="date"
                        data-testid="modal-reschedule-date"
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        className="w-full bg-[#FAF8F4] border border-[#D5CFBF] p-2.5 rounded-xl text-xs mt-1 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#374151]">
                        New Time Slot
                      </label>
                      <input
                        type="text"
                        data-testid="modal-reschedule-time"
                        placeholder="e.g. 11:30 AM"
                        value={rescheduleTime}
                        onChange={(e) => setRescheduleTime(e.target.value)}
                        className="w-full bg-[#FAF8F4] border border-[#D5CFBF] p-2.5 rounded-xl text-xs mt-1 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#374151]">
                        Admin Internal Note (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Rescheduled per patient telephone request"
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        className="w-full bg-[#FAF8F4] border border-[#D5CFBF] p-2.5 rounded-xl text-xs mt-1 outline-none"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E8E4DA] flex flex-wrap items-center justify-end gap-3">
                    <button
                      onClick={() => setSelectedAppointment(null)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-[#6B7280] hover:bg-[#FAF8F4]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      data-testid="modal-reschedule-wa-btn"
                      onClick={() =>
                        openWhatsAppForAppointment(
                          {
                            ...selectedAppointment,
                            appointment_date:
                              rescheduleDate ||
                              selectedAppointment.appointment_date,
                            appointment_time:
                              rescheduleTime ||
                              selectedAppointment.appointment_time,
                          },
                          "RESCHEDULED",
                        )
                      }
                      className="inline-flex items-center gap-1 bg-[#25D366]/10 hover:bg-[#25D366]/25 text-[#128C7E] border border-[#25D366]/50 px-4 py-2 rounded-xl text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send Reschedule via WhatsApp</span>
                    </button>
                    <button
                      data-testid="modal-reschedule-submit-btn"
                      onClick={() => handleReschedule(selectedAppointment.id)}
                      className="bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-5 py-2 rounded-xl text-xs font-bold shadow-sm"
                    >
                      Save Reschedule
                    </button>
                  </div>
              </Modal>
            )}
          </div>
        )}

        {/* TAB 3: SCHEDULE & SLOTS MANAGEMENT */}
        {activeTab === "schedule" && scheduleData && (
          <div
            className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E4DA] shadow-sm space-y-6"
            data-testid="admin-schedule-tab"
          >
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">
                Schedule & Slot Configuration
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Configure clinic opening hours, slot durations, break intervals,
                and blocked dates. Changes immediately reflect in patient
                booking calculations.
              </p>
            </div>

            <form
              onSubmit={handleSaveSchedule}
              className="space-y-6"
              data-testid="schedule-form"
            >
              {/* Slot length (the same for every day) */}
              <div className="space-y-1.5 max-w-xs">
                <label className="block text-xs font-bold text-[#374151]">
                  Slot Duration (all days)
                </label>
                <select
                  data-testid="schedule-slot-duration"
                  value={scheduleData.slot_duration_minutes}
                  onChange={(e) =>
                    setScheduleData({
                      ...scheduleData,
                      slot_duration_minutes: parseInt(e.target.value),
                    })
                  }
                  className={selectClass(false, "w-full")}
                >
                  {SLOT_DURATION_OPTIONS.map((opt) => (
                    <option key={opt.minutes} value={opt.minutes}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <FieldError
                  id="schedule-duration-error"
                  message={scheduleErrors.duration}
                />
              </div>

              {/* Same hours every day */}
              <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#E8E4DA] space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#1F2937]">
                      Same hours every day
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      Turn off to set different hours for specific days, such as
                      a shorter Saturday.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={same}
                    data-testid="same-hours-switch"
                    onClick={switchSameHours}
                    className={`relative inline-flex h-7 w-12 flex-shrink-0 items-center rounded-full transition-colors ${same ? "bg-[#4A6B5D]" : "bg-[#D5CFBF]"}`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${same ? "translate-x-6" : "translate-x-1"}`}
                    />
                  </button>
                </div>
                {confirmSame && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-900 space-y-3">
                    <p>
                      Your days currently have different hours. Using the same
                      hours every day will replace them with {firstOpenDay}’s
                      hours.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={confirmUseSame}
                        className="px-4 py-2 rounded-xl bg-[#4A6B5D] text-white text-xs font-bold"
                      >
                        Use {firstOpenDay}’s hours
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmSame(false)}
                        className="px-4 py-2 rounded-xl bg-white border border-[#D5CFBF] text-xs font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {same ? (
                /* One editor for every open day */
                <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#E8E4DA] space-y-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151]">
                    Open Days
                  </label>
                  <div
                    className={`flex flex-wrap gap-2 ${scheduleErrors.days ? "p-2 rounded-xl border border-red-400" : ""}`}
                  >
                    {DAY_NAMES.map((day) => {
                      const isOpen = !!scheduleData.day_hours?.[day];
                      return (
                        <button
                          key={day}
                          type="button"
                          data-testid={`working-day-${day.toLowerCase()}`}
                          onClick={() => toggleDay(day)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            isOpen
                              ? "bg-[#4A6B5D] text-white shadow-sm"
                              : "bg-white border border-[#E8E4DA] text-[#6B7280]"
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                  <FieldError
                    id="schedule-days-error"
                    message={scheduleErrors.days}
                  />
                  {commonHours && (
                    <>
                      {renderHourSelects(
                        commonHours,
                        commonErr,
                        applyCommon,
                        "schedule-all",
                      )}
                      {renderBreakControls(
                        commonHours,
                        commonErr,
                        applyCommon,
                        "schedule-all",
                      )}
                    </>
                  )}
                </div>
              ) : (
                /* One collapsible bar for each day */
                <div className="space-y-3">
                  <FieldError
                    id="schedule-days-error"
                    message={scheduleErrors.days}
                  />
                  {DAY_NAMES.map((day) => {
                    const h = scheduleData.day_hours?.[day];
                    const err = scheduleErrors.perDay?.[day] || {};
                    const idPrefix = `schedule-${day.toLowerCase()}`;
                    return (
                      <AccordionItem
                        key={day}
                        id={`day-${day.toLowerCase()}`}
                        title={day}
                        summary={summarizeDay(h)}
                        open={openDay === day}
                        onToggle={() =>
                          setOpenDay(openDay === day ? null : day)
                        }
                        hasError={Object.keys(err).length > 0}
                        status={h ? "open" : "closed"}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={!!h}
                            data-testid={`working-day-${day.toLowerCase()}`}
                            onClick={() => toggleDay(day)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                              h
                                ? "bg-[#4A6B5D] text-white shadow-sm"
                                : "bg-white border border-[#E8E4DA] text-[#6B7280]"
                            }`}
                          >
                            {h ? "Open" : "Closed"}
                          </button>
                          <span className="text-xs text-[#6B7280]">
                            {h
                              ? "Tap to close this day"
                              : "Tap to open this day"}
                          </span>
                        </div>
                        {h && (
                          <>
                            {renderHourSelects(
                              h,
                              err,
                              (patch) => updateDay(day, patch),
                              idPrefix,
                            )}
                            {renderBreakControls(
                              h,
                              err,
                              (patch) => updateDay(day, patch),
                              idPrefix,
                            )}
                          </>
                        )}
                      </AccordionItem>
                    );
                  })}
                </div>
              )}

              {scheduleSubmitError && (
                <div
                  role="alert"
                  className="p-4 sm:p-5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] text-sm sm:text-base flex items-center gap-3"
                >
                  <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                  <span>{scheduleSubmitError}</span>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingSchedule}
                  data-testid="save-schedule-btn"
                  className="bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-7 py-3 rounded-xl font-bold text-xs shadow-sm flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {savingSchedule
                      ? "Saving Settings..."
                      : "Save Schedule Settings"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 4: CLINIC INFORMATION CMS */}
        {activeTab === "content" && contentData && (
          <div
            className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E4DA] shadow-sm space-y-6"
            data-testid="admin-content-tab"
          >
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">
                Clinic Information & Content CMS
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Update clinic details, dentist bio, phone number, and hero copy
                without touching code.
              </p>
            </div>

            <form
              onSubmit={handleSaveContent}
              className="space-y-4"
              data-testid="content-form"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ValidatedInput
                  id="content-name"
                  testId="content-name-input"
                  small
                  labelClassName={ADMIN_LABEL}
                  label="Clinic Brand Name"
                  maxLength={60}
                  value={contentData.name || ""}
                  onChange={(v) => setContentData({ ...contentData, name: v })}
                  validate={validateClinicName}
                  forceShow={contentSubmitted}
                />
                <ValidatedInput
                  id="content-category"
                  testId="content-category-input"
                  small
                  labelClassName={ADMIN_LABEL}
                  label="Category (shown under the clinic name)"
                  maxLength={40}
                  placeholder="e.g. Dental Clinic"
                  value={contentData.category || ""}
                  onChange={(v) =>
                    setContentData({ ...contentData, category: v })
                  }
                  validate={validateCategory}
                  forceShow={contentSubmitted}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ValidatedInput
                  id="content-doctor-name"
                  testId="content-doctor-name-input"
                  small
                  labelClassName={ADMIN_LABEL}
                  label="Doctor Name"
                  maxLength={60}
                  value={contentData.doctor_name || ""}
                  onChange={(v) =>
                    setContentData({ ...contentData, doctor_name: v })
                  }
                  validate={validateDoctorName}
                  forceShow={contentSubmitted}
                />
                <ValidatedInput
                  id="content-doctor-title"
                  testId="content-doctor-title-input"
                  small
                  labelClassName={ADMIN_LABEL}
                  label="Doctor Title"
                  maxLength={50}
                  placeholder="e.g. Owner & Head Dentist"
                  value={contentData.doctor_title || ""}
                  onChange={(v) =>
                    setContentData({ ...contentData, doctor_title: v })
                  }
                  validate={validateDoctorTitle}
                  forceShow={contentSubmitted}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ValidatedInput
                  id="content-phone"
                  testId="content-phone-input"
                  small
                  labelClassName={ADMIN_LABEL}
                  label="Clinic Phone Number"
                  prefix="+91"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="98765 43210"
                  value={phoneDigits}
                  onChange={(v) =>
                    setPhoneDigits(v.replace(/\D/g, "").slice(0, 10))
                  }
                  onPaste={(e) => {
                    e.preventDefault();
                    setPhoneDigits(
                      cleanPastedPhone(e.clipboardData.getData("text")),
                    );
                  }}
                  validate={validateClinicPhone}
                  forceShow={contentSubmitted}
                />
                <ValidatedInput
                  id="content-whatsapp"
                  testId="content-whatsapp-input"
                  small
                  labelClassName={ADMIN_LABEL}
                  label="WhatsApp Number (a mobile)"
                  prefix="+91"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="98765 43210"
                  value={whatsappDigits}
                  onChange={(v) =>
                    setWhatsappDigits(v.replace(/\D/g, "").slice(0, 10))
                  }
                  onPaste={(e) => {
                    e.preventDefault();
                    setWhatsappDigits(
                      cleanPastedPhone(e.clipboardData.getData("text")),
                    );
                  }}
                  validate={validateWhatsapp}
                  earlyValidate={validateWhatsappStart}
                  forceShow={contentSubmitted}
                />
              </div>

              <div className="space-y-1">
                <ValidatedInput
                  id="content-area"
                  testId="content-area-input"
                  small
                  labelClassName={ADMIN_LABEL}
                  label="Area / City"
                  maxLength={60}
                  placeholder="e.g. Pimpri, Pune"
                  value={contentData.area || ""}
                  onChange={(v) => setContentData({ ...contentData, area: v })}
                  validate={validateArea}
                  forceShow={contentSubmitted}
                />
                <p className="text-[10px] text-[#6B7280]">
                  Write it as “Area, City”. It appears in about 20 places across
                  the site.
                </p>
              </div>

              <ValidatedInput
                id="content-address"
                testId="content-address-input"
                small
                labelClassName={ADMIN_LABEL}
                label="Clinic Address"
                maxLength={250}
                value={contentData.address || ""}
                onChange={(v) => setContentData({ ...contentData, address: v })}
                validate={validateAddress}
                forceShow={contentSubmitted}
              />

              <div className="space-y-4 pt-2 border-t border-[#E8E4DA]">
                <div className="pt-2">
                  <label className="block text-xs font-bold text-[#374151]">
                    Google Maps
                  </label>
                  <p className="text-[10px] text-[#6B7280]">
                    Kept separate from Social Links since it's a location, not a
                    social platform.
                  </p>
                </div>

                <ValidatedInput
                  id="content-maps-link"
                  testId="content-maps-link-input"
                  small
                  labelClassName={ADMIN_LABEL}
                  label='Maps Link (for "Open on Google Maps" buttons)'
                  type="url"
                  maxLength={500}
                  placeholder="https://maps.google.com/?q=..."
                  value={contentData.google_maps_url || ""}
                  onChange={(v) =>
                    setContentData({ ...contentData, google_maps_url: v })
                  }
                  validate={validateMapsLink}
                  forceShow={contentSubmitted}
                />

                <div className="space-y-1">
                  <ValidatedInput
                    id="content-maps-embed"
                    testId="content-maps-embed-input"
                    small
                    labelClassName={ADMIN_LABEL}
                    as="textarea"
                    rows={2}
                    label="Embedded Map Code (for the map shown on the Home & Contact pages)"
                    maxLength={2000}
                    placeholder="Paste the code from Google Maps here"
                    value={contentData.google_maps_embed || ""}
                    onChange={(v) =>
                      setContentData({
                        ...contentData,
                        google_maps_embed: extractEmbedSrc(v),
                      })
                    }
                    validate={validateMapEmbed}
                    forceShow={contentSubmitted}
                  />
                  <p className="text-[10px] text-[#6B7280]">
                    In Google Maps: search your clinic → Share → Embed a map →
                    Copy HTML, then paste the whole code here. We keep just the
                    link.
                  </p>
                </div>
              </div>

              <ValidatedInput
                id="content-bio"
                testId="content-bio-input"
                small
                labelClassName={ADMIN_LABEL}
                as="textarea"
                rows={4}
                counter
                label="Doctor Bio / Philosophy"
                maxLength={600}
                value={contentData.doctor_bio || ""}
                onChange={(v) =>
                  setContentData({ ...contentData, doctor_bio: v })
                }
                validate={validateBio}
                forceShow={contentSubmitted}
              />

              <div className="space-y-2 pt-2 border-t border-[#E8E4DA]">
                <label className="block text-xs font-bold text-[#374151] pt-2">
                  Social Links
                </label>
                <p className="text-[10px] text-[#6B7280]">
                  Only platforms you add here will show as icons on the public
                  site. Leave a platform out if you don't have one.
                </p>
                {(contentData.social_links || []).map((link, idx) => {
                  const usedElsewhere = new Set(
                    (contentData.social_links || [])
                      .filter((_, i) => i !== idx)
                      .map((l) => l.platform),
                  );
                  const options = SOCIAL_PLATFORMS.filter(
                    (p) => !usedElsewhere.has(p),
                  );
                  const err = socialRowError(link);
                  const showErr = !!err && (socialShowAll || socialSeen[idx]);
                  const markSeen = () =>
                    setSocialSeen((s) => ({ ...s, [idx]: true }));
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center gap-2">
                        <select
                          value={link.platform || ""}
                          onChange={(e) => {
                            const updated = [...contentData.social_links];
                            updated[idx] = {
                              ...updated[idx],
                              platform: e.target.value,
                            };
                            setContentData({
                              ...contentData,
                              social_links: updated,
                            });
                          }}
                          onBlur={markSeen}
                          className={`bg-[#FAF8F4] border ${showErr && !link.platform ? "border-red-400" : "border-[#D5CFBF]"} p-2.5 rounded-xl text-xs outline-none w-36`}
                        >
                          <option value="" disabled>
                            Select platform
                          </option>
                          {link.platform &&
                            !options.includes(link.platform) && (
                              <option value={link.platform}>
                                {link.platform}
                              </option>
                            )}
                          {options.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                        <input
                          type="url"
                          placeholder={
                            SOCIAL_HINTS[link.platform] || "https://..."
                          }
                          value={link.url}
                          onChange={(e) => {
                            const updated = [...contentData.social_links];
                            updated[idx] = {
                              ...updated[idx],
                              url: e.target.value,
                            };
                            setContentData({
                              ...contentData,
                              social_links: updated,
                            });
                          }}
                          onBlur={markSeen}
                          className={`flex-1 bg-[#FAF8F4] border ${showErr && link.platform ? "border-red-400" : "border-[#D5CFBF]"} p-2.5 rounded-xl text-xs outline-none`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = contentData.social_links.filter(
                              (_, i) => i !== idx,
                            );
                            setContentData({
                              ...contentData,
                              social_links: updated,
                            });
                            setSocialSeen({});
                          }}
                          className="text-[#9CA3AF] hover:text-[#EF4444] p-1"
                          title="Remove this link"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                      {showErr && (
                        <p
                          role="alert"
                          data-social-error="true"
                          className="text-sm text-red-600"
                        >
                          {err}
                        </p>
                      )}
                    </div>
                  );
                })}
                {(() => {
                  const rows = contentData.social_links || [];
                  const allUsed = rows.length >= SOCIAL_PLATFORMS.length;
                  return (
                    <button
                      type="button"
                      disabled={allUsed}
                      onClick={() =>
                        setContentData({
                          ...contentData,
                          social_links: [...rows, { platform: "", url: "" }],
                        })
                      }
                      className={`text-xs font-bold ${allUsed ? "text-[#9CA3AF] cursor-not-allowed" : "text-[#4A6B5D] hover:underline"}`}
                    >
                      {allUsed
                        ? "All four platforms added"
                        : "+ Add Social Link"}
                    </button>
                  );
                })()}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingContent}
                  data-testid="save-content-btn"
                  className="bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-7 py-3 rounded-xl font-bold text-xs shadow-sm flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {savingContent
                      ? "Saving Content..."
                      : "Save Clinic Information"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 5: TREATMENTS CMS */}
        {activeTab === "treatments" && (
          <div className="space-y-6" data-testid="admin-treatments-tab">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1F2937]">
                  Treatments Manager ({treatmentsList.length})
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Tap a treatment to edit it.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddTreatment}
                data-testid="add-treatment-btn"
                className="flex-shrink-0 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Treatment</span>
              </button>
            </div>

            <input
              type="search"
              data-testid="treatment-search-input"
              placeholder="Search treatments..."
              value={treatSearch}
              onChange={(e) => setTreatSearch(e.target.value)}
              className="w-full bg-white border border-[#D5CFBF] px-3 py-2.5 rounded-xl text-sm outline-none"
            />

            <div
              className="flex items-center gap-2 overflow-x-auto pb-1"
              data-testid="treatment-category-chips"
            >
              {["All", ...usedCategories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTreatCat(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                    treatCat === cat
                      ? "bg-[#4A6B5D] text-white shadow-sm"
                      : "bg-white border border-[#E8E4DA] text-[#4B5563] hover:bg-[#F3F0E6]"
                  }`}
                >
                  {cat} (
                  {cat === "All"
                    ? treatmentsList.length
                    : treatmentsList.filter((t) => t.category === cat).length}
                  )
                </button>
              ))}
            </div>

            <Modal
              open={treatPanelOpen}
              onClose={() => setTreatPanelOpen(false)}
              labelledBy="treatment-panel-title"
              panelRef={treatmentFormRef}
            >
              <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-[#E8E4DA]">
                <h3
                  id="treatment-panel-title"
                  className="font-serif text-lg font-bold text-[#1F2937]"
                >
                  {editingTreatment ? "Edit Treatment" : "Add New Treatment"}
                </h3>
                <button
                  type="button"
                  onClick={() => setTreatPanelOpen(false)}
                  className="p-2 text-[#6B7280] hover:text-[#1F2937]"
                  aria-label="Close"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <form
                  id="treatment-form"
                  onSubmit={handleSaveTreatment}
                  noValidate
                  className="space-y-3"
                  data-testid="treatment-form"
                >
                  <AccordionItem
                    id="treat-basics"
                    title="Basics"
                    summary={`${newTreatment.name || "New treatment"}${newTreatment.category ? " · " + newTreatment.category : ""}`}
                    open={treatOpen === "basics"}
                    onToggle={() =>
                      setTreatOpen(treatOpen === "basics" ? "" : "basics")
                    }
                    hasError={
                      treatSubmitted && treatErrors.sectionErrors.basics
                    }
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <ValidatedInput
                        id="treat-name"
                        testId="treatment-name-input"
                        small
                        labelClassName={ADMIN_LABEL}
                        label="Treatment Name"
                        maxLength={60}
                        placeholder="e.g. Root Canal Treatment"
                        value={newTreatment.name}
                        onChange={handleTreatmentNameChange}
                        validate={() => treatErrors.name}
                        forceShow={treatSubmitted}
                      />
                      <ValidatedInput
                        id="treat-slug"
                        testId="treatment-slug-input"
                        small
                        labelClassName={ADMIN_LABEL}
                        label="URL Slug"
                        maxLength={50}
                        placeholder="e.g. root-canal-treatment"
                        value={newTreatment.slug}
                        onChange={(v) => {
                          setSlugManuallyEdited(true);
                          setNewTreatment({
                            ...newTreatment,
                            slug: slugify(v),
                          });
                        }}
                        validate={() => treatErrors.slug}
                        forceShow={treatSubmitted}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className={ADMIN_LABEL}>Category</label>
                        <select
                          value={newCatMode ? "__new__" : newTreatment.category}
                          onChange={(e) => {
                            if (e.target.value === "__new__") {
                              setNewCatMode(true);
                              setNewCatName("");
                              setNewTreatment({
                                ...newTreatment,
                                category: "",
                              });
                            } else {
                              setNewCatMode(false);
                              setNewTreatment({
                                ...newTreatment,
                                category: e.target.value,
                              });
                            }
                          }}
                          onBlur={() => setCatTouched(true)}
                          aria-invalid={
                            !newCatMode &&
                            (treatSubmitted || catTouched) &&
                            treatErrors.category
                              ? "true"
                              : "false"
                          }
                          className={selectClass(
                            !newCatMode &&
                              (treatSubmitted || catTouched) &&
                              !!treatErrors.category,
                            "w-full",
                          )}
                        >
                          <option value="" disabled>
                            Select category...
                          </option>
                          {categoryOptions.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                          <option value="__new__">+ Add new category…</option>
                        </select>
                        {!newCatMode && (treatSubmitted || catTouched) && (
                          <FieldError
                            id="treat-category-error"
                            message={treatErrors.category}
                          />
                        )}
                        {newCatMode && (
                          <div className="space-y-1">
                            <input
                              type="text"
                              maxLength={40}
                              data-testid="new-category-input"
                              placeholder="New category name, e.g. Dental Implants"
                              value={newCatName}
                              onChange={(e) => {
                                const typed = e.target.value;
                                setNewCatName(typed);
                                const match = categoryOptions.find(
                                  (c) =>
                                    normalizeCategory(c) ===
                                    normalizeCategory(typed),
                                );
                                setNewTreatment({
                                  ...newTreatment,
                                  category:
                                    match || typed.replace(/\s+/g, " ").trim(),
                                });
                              }}
                              onBlur={() => setCatTouched(true)}
                              aria-invalid={
                                (treatSubmitted || catTouched) &&
                                treatErrors.category
                                  ? "true"
                                  : "false"
                              }
                              className={`w-full bg-white border ${(treatSubmitted || catTouched) && treatErrors.category ? "border-red-400" : "border-[#D5CFBF]"} px-3 py-2.5 sm:py-2 rounded-lg text-xs outline-none`}
                            />
                            {newCatName.trim() &&
                              categoryOptions.find(
                                (c) =>
                                  normalizeCategory(c) ===
                                  normalizeCategory(newCatName),
                              ) && (
                                <p className="text-xs text-[#4A6B5D]">
                                  This matches an existing category, so “
                                  {categoryOptions.find(
                                    (c) =>
                                      normalizeCategory(c) ===
                                      normalizeCategory(newCatName),
                                  )}
                                  ” will be used.
                                </p>
                              )}
                            {(treatSubmitted || catTouched) && (
                              <FieldError
                                id="treat-newcat-error"
                                message={
                                  newCatName.trim()
                                    ? treatErrors.category
                                    : "Please type the new category name."
                                }
                              />
                            )}
                          </div>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label className={ADMIN_LABEL}>Duration</label>
                        <select
                          value={newTreatment.duration}
                          onChange={(e) =>
                            setNewTreatment({
                              ...newTreatment,
                              duration: e.target.value,
                            })
                          }
                          className={selectClass(false, "w-full")}
                        >
                          {(DURATION_OPTIONS.includes(newTreatment.duration)
                            ? DURATION_OPTIONS
                            : [newTreatment.duration, ...DURATION_OPTIONS]
                          )
                            .filter(Boolean)
                            .map((label) => (
                              <option key={label} value={label}>
                                {label}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className={ADMIN_LABEL}>
                        Treatment Photo{editingTreatment ? "" : " *"}
                      </label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        data-testid="treatment-photo-input"
                        onChange={(e) => {
                          setTreatmentFile(e.target.files?.[0] || null);
                          setPhotoTouched(true);
                        }}
                        aria-invalid={
                          (treatSubmitted || photoTouched) && treatErrors.photo
                            ? "true"
                            : "false"
                        }
                        className={`w-full bg-white border ${(treatSubmitted || photoTouched) && treatErrors.photo ? "border-red-400" : "border-[#D5CFBF]"} p-2 rounded-lg text-xs outline-none file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#E8EFEA] file:text-[#2F4A3F]`}
                      />
                      {editingTreatment && (
                        <p className="text-[10px] text-[#6B7280]">
                          Leave the file picker empty to keep the current photo,
                          or choose a new file to replace it.
                        </p>
                      )}
                      {(treatSubmitted || photoTouched) && (
                        <FieldError
                          id="treat-photo-error"
                          message={treatErrors.photo}
                        />
                      )}
                    </div>
                  </AccordionItem>

                  <AccordionItem
                    id="treat-descriptions"
                    title="Descriptions"
                    summary={`Short ${String(newTreatment.short_description || "").length}/160 · Full ${String(newTreatment.full_description || "").length}/500`}
                    open={treatOpen === "descriptions"}
                    onToggle={() =>
                      setTreatOpen(
                        treatOpen === "descriptions" ? "" : "descriptions",
                      )
                    }
                    hasError={
                      treatSubmitted && treatErrors.sectionErrors.descriptions
                    }
                  >
                    <ValidatedInput
                      id="treat-short"
                      testId="treatment-short-input"
                      small
                      labelClassName={ADMIN_LABEL}
                      as="textarea"
                      rows={2}
                      counter
                      maxLength={160}
                      label="Short Description (shown on treatment cards)"
                      value={newTreatment.short_description}
                      onChange={(v) =>
                        setNewTreatment({
                          ...newTreatment,
                          short_description: v,
                        })
                      }
                      validate={() => treatErrors.short}
                      forceShow={treatSubmitted}
                    />
                    <ValidatedInput
                      id="treat-full"
                      testId="treatment-full-input"
                      small
                      labelClassName={ADMIN_LABEL}
                      as="textarea"
                      rows={4}
                      counter
                      maxLength={500}
                      label="Full Description (shown on the treatment's own page)"
                      value={newTreatment.full_description}
                      onChange={(v) =>
                        setNewTreatment({
                          ...newTreatment,
                          full_description: v,
                        })
                      }
                      validate={() => treatErrors.full}
                      forceShow={treatSubmitted}
                    />
                  </AccordionItem>

                  <AccordionItem
                    id="treat-highlights"
                    title="Highlights"
                    summary={`${newTreatment.highlights.filter((h) => String(h).trim()).length} added`}
                    open={treatOpen === "highlights"}
                    onToggle={() =>
                      setTreatOpen(
                        treatOpen === "highlights" ? "" : "highlights",
                      )
                    }
                    hasError={
                      treatSubmitted && treatErrors.sectionErrors.highlights
                    }
                  >
                    {newTreatment.highlights.map((h, idx) => {
                      const err = treatErrors.highlights[idx];
                      const show =
                        !!err && (treatSubmitted || rowSeen[`h${idx}`]);
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={60}
                              placeholder={`Highlight ${idx + 1} (e.g. Pain-free procedure)`}
                              value={h}
                              onChange={(e) =>
                                handleHighlightChange(idx, e.target.value)
                              }
                              onBlur={() =>
                                setRowSeen((s) => ({ ...s, [`h${idx}`]: true }))
                              }
                              aria-invalid={show ? "true" : "false"}
                              className={`flex-1 bg-white border ${show ? "border-red-400" : "border-[#D5CFBF]"} px-3 py-2.5 sm:py-2 rounded-lg text-xs outline-none`}
                            />
                            {newTreatment.highlights.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  removeHighlightRow(idx);
                                  setRowSeen({});
                                }}
                                className="text-[#9CA3AF] hover:text-[#EF4444] p-1"
                                title="Remove this highlight"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          {show && (
                            <FieldError
                              id={`treat-highlight-${idx}-error`}
                              message={err}
                            />
                          )}
                        </div>
                      );
                    })}
                    <FieldError
                      id="treat-highlights-total-error"
                      message={treatErrors.highlightsTotal}
                    />
                    <button
                      type="button"
                      disabled={newTreatment.highlights.length >= 8}
                      onClick={addHighlightRow}
                      className={`text-xs font-bold ${newTreatment.highlights.length >= 8 ? "text-[#9CA3AF] cursor-not-allowed" : "text-[#4A6B5D] hover:underline"}`}
                    >
                      {newTreatment.highlights.length >= 8
                        ? "Maximum 8 highlights"
                        : "+ Add Highlight"}
                    </button>
                  </AccordionItem>

                  <AccordionItem
                    id="treat-faqs"
                    title="FAQs"
                    summary={`${newTreatment.faqs.filter((f) => String(f.q).trim() || String(f.a).trim()).length} added`}
                    open={treatOpen === "faqs"}
                    onToggle={() =>
                      setTreatOpen(treatOpen === "faqs" ? "" : "faqs")
                    }
                    hasError={treatSubmitted && treatErrors.sectionErrors.faqs}
                  >
                    {newTreatment.faqs.map((f, idx) => {
                      const err = treatErrors.faqs[idx] || { q: "", a: "" };
                      const showQ =
                        !!err.q && (treatSubmitted || rowSeen[`fq${idx}`]);
                      const showA =
                        !!err.a && (treatSubmitted || rowSeen[`fa${idx}`]);
                      return (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-white border border-[#E8E4DA] space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={120}
                              placeholder="Question"
                              value={f.q}
                              onChange={(e) =>
                                handleFaqChange(idx, "q", e.target.value)
                              }
                              onBlur={() =>
                                setRowSeen((s) => ({
                                  ...s,
                                  [`fq${idx}`]: true,
                                }))
                              }
                              aria-invalid={showQ ? "true" : "false"}
                              className={`flex-1 bg-[#FAF8F4] border ${showQ ? "border-red-400" : "border-[#D5CFBF]"} px-3 py-2.5 sm:py-2 rounded-lg text-xs outline-none`}
                            />
                            {newTreatment.faqs.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  removeFaqRow(idx);
                                  setRowSeen({});
                                }}
                                className="text-[#9CA3AF] hover:text-[#EF4444] p-1"
                                title="Remove this FAQ"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          {showQ && (
                            <FieldError
                              id={`treat-faq-${idx}-q-error`}
                              message={err.q}
                            />
                          )}
                          <textarea
                            rows="2"
                            maxLength={400}
                            placeholder="Answer"
                            value={f.a}
                            onChange={(e) =>
                              handleFaqChange(idx, "a", e.target.value)
                            }
                            onBlur={() =>
                              setRowSeen((s) => ({ ...s, [`fa${idx}`]: true }))
                            }
                            aria-invalid={showA ? "true" : "false"}
                            className={`w-full bg-[#FAF8F4] border ${showA ? "border-red-400" : "border-[#D5CFBF]"} px-3 py-2.5 sm:py-2 rounded-lg text-xs outline-none`}
                          ></textarea>
                          {showA && (
                            <FieldError
                              id={`treat-faq-${idx}-a-error`}
                              message={err.a}
                            />
                          )}
                        </div>
                      );
                    })}
                    <FieldError
                      id="treat-faqs-total-error"
                      message={treatErrors.faqsTotal}
                    />
                    <button
                      type="button"
                      disabled={newTreatment.faqs.length >= 8}
                      onClick={addFaqRow}
                      className={`text-xs font-bold ${newTreatment.faqs.length >= 8 ? "text-[#9CA3AF] cursor-not-allowed" : "text-[#4A6B5D] hover:underline"}`}
                    >
                      {newTreatment.faqs.length >= 8
                        ? "Maximum 8 FAQs"
                        : "+ Add FAQ"}
                    </button>
                  </AccordionItem>
                </form>
              </div>
              <div className="flex justify-end gap-2 px-4 sm:px-6 py-3 border-t border-[#E8E4DA] bg-white">
                <button
                  type="button"
                  onClick={handleCancelEditTreatment}
                  className="bg-white border border-[#D5CFBF] hover:bg-[#FAF8F4] text-[#4B5563] px-5 py-2.5 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="treatment-form"
                  disabled={savingTreatment}
                  className="bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 disabled:opacity-60"
                >
                  {editingTreatment ? (
                    <Save className="w-4 h-4" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {savingTreatment
                      ? "Saving..."
                      : editingTreatment
                        ? "Update Treatment"
                        : "Add Treatment"}
                  </span>
                </button>
              </div>
            </Modal>

            <div className="space-y-2" data-testid="treatments-list">
              {visibleTreatments.length === 0 && (
                <div className="p-6 text-center text-sm text-[#6B7280] bg-white border border-[#E8E4DA] rounded-xl">
                  No treatments match your search.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setTreatSearch("");
                      setTreatCat("All");
                    }}
                    className="font-bold text-[#4A6B5D] underline"
                  >
                    Clear filters
                  </button>
                </div>
              )}
              {visibleTreatments.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center gap-2 p-2.5 sm:p-3 rounded-xl bg-white border border-[#E8E4DA] shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => handleEditTreatmentClick(t)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    title="Edit treatment"
                  >
                    <img
                      src={t.image_url}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg object-cover bg-[#FAF8F4] flex-shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif font-bold text-sm sm:text-base text-[#1F2937] truncate">
                        {t.name}
                      </span>
                      <span className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-bold text-[#4A6B5D] bg-[#E8EFEA] px-2 py-0.5 rounded truncate max-w-[65%]">
                          {t.category}
                        </span>
                        <span className="text-[11px] text-[#9CA3AF] whitespace-nowrap">
                          {t.duration || "30 mins"}
                        </span>
                      </span>
                    </span>
                  </button>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Link
                      to={`/treatments/${t.slug}`}
                      target="_blank"
                      className="hidden sm:inline text-xs font-bold text-[#4A6B5D] hover:underline px-2"
                    >
                      View →
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleEditTreatmentClick(t)}
                      className="p-2 text-[#9CA3AF] hover:text-[#4A6B5D]"
                      title="Edit treatment"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTreatment(t)}
                      className="p-2 text-[#9CA3AF] hover:text-[#EF4444]"
                      title="Delete treatment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: GALLERY PHOTOS */}
        {activeTab === "gallery" && (
          <div className="space-y-6" data-testid="admin-gallery-tab">
                        <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1F2937]">Gallery Manager ({galleryList.length})</h2>
                <p className="text-xs text-[#6B7280]">Tap the pencil on a photo to edit it.</p>
              </div>
              <button
                type="button"
                onClick={openAddGallery}
                data-testid="add-gallery-btn"
                className="flex-shrink-0 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Photo</span>
              </button>
            </div>

            <Modal
              open={galleryPanelOpen}
              onClose={() => setGalleryPanelOpen(false)}
              labelledBy="gallery-panel-title"
              panelRef={galleryFormRef}
            >
              <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-[#E8E4DA]">
                <h3 id="gallery-panel-title" className="font-serif text-lg font-bold text-[#1F2937]">
                  {editingGalleryId ? 'Edit Photo' : 'Add New Photo'}
                </h3>
                <button
                  type="button"
                  onClick={() => setGalleryPanelOpen(false)}
                  className="p-2 text-[#6B7280] hover:text-[#1F2937]"
                  aria-label="Close"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <form id="gallery-form" onSubmit={handleAddGallery} noValidate className="space-y-3" data-testid="gallery-form">
                  <ValidatedInput
                    id="gallery-title" testId="gallery-title-input" small labelClassName={ADMIN_LABEL}
                    label="Photo Title" maxLength={60} placeholder="e.g. Reception Lounge"
                    value={newGalleryItem.title}
                    onChange={(v) => setNewGalleryItem({ ...newGalleryItem, title: v })}
                    validate={() => galleryErrors.title} forceShow={gallerySubmitted}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className={ADMIN_LABEL}>Category</label>
                      <select
                        value={newGalleryItem.category}
                        onChange={(e) => setNewGalleryItem({ ...newGalleryItem, category: e.target.value })}
                        className={selectClass(false, 'w-full')}
                      >
                        {GALLERY_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <ValidatedInput
                      id="gallery-order" testId="gallery-order-input" small labelClassName={ADMIN_LABEL}
                      label="Order (lower shows first)" inputMode="numeric" maxLength={3} placeholder="e.g. 7"
                      value={newGalleryItem.order}
                      onChange={(v) => setNewGalleryItem({ ...newGalleryItem, order: v.replace(/\D/g, '').slice(0, 3) })}
                      validate={() => galleryErrors.order} forceShow={gallerySubmitted}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={ADMIN_LABEL}>Photo{editingGalleryId ? '' : ' *'}</label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      data-testid="gallery-photo-input"
                      onChange={(e) => {
                        setGalleryFile(e.target.files?.[0] || null);
                        setGalleryPhotoTouched(true);
                      }}
                      aria-invalid={(gallerySubmitted || galleryPhotoTouched) && galleryErrors.photo ? 'true' : 'false'}
                      className={`w-full bg-white border ${(gallerySubmitted || galleryPhotoTouched) && galleryErrors.photo ? 'border-red-400' : 'border-[#D5CFBF]'} p-2 rounded-lg text-xs outline-none file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#E8EFEA] file:text-[#2F4A3F]`}
                    />
                    {editingGalleryId && (
                      <p className="text-[10px] text-[#6B7280]">
                        Leave the file picker empty to keep the current photo, or choose a new file to replace it.
                      </p>
                    )}
                    {(gallerySubmitted || galleryPhotoTouched) && (
                      <FieldError id="gallery-photo-error" message={galleryErrors.photo} />
                    )}
                  </div>

                  <ValidatedInput
                    id="gallery-description" testId="gallery-description-input" small labelClassName={ADMIN_LABEL}
                    as="textarea" rows={2} counter maxLength={160}
                    label="Description (optional)"
                    value={newGalleryItem.description}
                    onChange={(v) => setNewGalleryItem({ ...newGalleryItem, description: v })}
                    validate={() => galleryErrors.description} forceShow={gallerySubmitted}
                  />
                </form>
              </div>
              <div className="flex justify-end gap-2 px-4 sm:px-6 py-3 border-t border-[#E8E4DA] bg-white">
                <button
                  type="button"
                  onClick={handleCancelEditGallery}
                  className="bg-white border border-[#D5CFBF] hover:bg-[#FAF8F4] text-[#4B5563] px-5 py-2.5 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="gallery-form"
                  disabled={uploadingGallery}
                  className="bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 disabled:opacity-60"
                >
                  {editingGalleryId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{uploadingGallery ? 'Saving...' : editingGalleryId ? 'Update Photo' : 'Add Photo'}</span>
                </button>
              </div>
            </Modal>

            {/* Current Photos */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {galleryList.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-white border border-[#E8E4DA] space-y-2 shadow-sm relative group"
                >
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#FAF8F4]">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-[#1F2937] text-xs break-words">
                        {item.title}
                      </p>
                      <span className="text-[10px] text-[#6B7280]">
                        {item.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEditGalleryClick(item)}
                        className="text-[#9CA3AF] hover:text-[#4A6B5D] p-1"
                        title="Edit photo"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteGallery(item)}
                        className="text-[#9CA3AF] hover:text-[#EF4444] p-1"
                        title="Delete photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: TESTIMONIALS */}
        {activeTab === "testimonials" && (
          <div className="space-y-6" data-testid="admin-testimonials-tab">
            <div
              ref={testimonialFormRef}
              className="scroll-mt-24 bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E4DA] shadow-sm space-y-4"
            >
              <h3 className="font-serif text-lg font-bold text-[#1F2937]">
                {editingTestimonialId
                  ? "Edit Patient Review"
                  : "Add Patient Review"}
              </h3>
              <form onSubmit={handleAddTestimonial} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Patient Name (e.g. S. Nair)"
                    value={newTestimonial.author_name}
                    onChange={(e) =>
                      setNewTestimonial({
                        ...newTestimonial,
                        author_name: e.target.value,
                      })
                    }
                    className="bg-[#FAF8F4] border border-[#D5CFBF] p-2.5 rounded-xl text-xs outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Treatment Tag (e.g. Teeth Cleaning)"
                    value={newTestimonial.treatment_tag}
                    onChange={(e) =>
                      setNewTestimonial({
                        ...newTestimonial,
                        treatment_tag: e.target.value,
                      })
                    }
                    className="bg-[#FAF8F4] border border-[#D5CFBF] p-2.5 rounded-xl text-xs outline-none"
                  />
                  <select
                    value={newTestimonial.rating}
                    onChange={(e) =>
                      setNewTestimonial({
                        ...newTestimonial,
                        rating: parseInt(e.target.value),
                      })
                    }
                    className="bg-[#FAF8F4] border border-[#D5CFBF] p-2.5 rounded-xl text-xs outline-none"
                  >
                    <option value={5}>5 Stars ★★★★★</option>
                    <option value={4}>4 Stars ★★★★</option>
                    <option value={3}>3 Stars ★★★</option>
                    <option value={2}>2 Stars ★★</option>
                    <option value={1}>1 Star ★</option>
                  </select>
                </div>
                <textarea
                  rows="2"
                  required
                  placeholder="Review text..."
                  value={newTestimonial.review_text}
                  onChange={(e) =>
                    setNewTestimonial({
                      ...newTestimonial,
                      review_text: e.target.value,
                    })
                  }
                  className="w-full bg-[#FAF8F4] border border-[#D5CFBF] p-2.5 rounded-xl text-xs outline-none"
                ></textarea>
                <div className="flex justify-end gap-2">
                  {editingTestimonialId && (
                    <button
                      type="button"
                      onClick={handleCancelEditTestimonial}
                      className="bg-white border border-[#D5CFBF] hover:bg-[#FAF8F4] text-[#4B5563] px-5 py-2.5 rounded-xl text-xs font-bold"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
                  >
                    {editingTestimonialId ? (
                      <Save className="w-4 h-4" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>
                      {editingTestimonialId ? "Update Review" : "Save Review"}
                    </span>
                  </button>
                </div>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {testimonialsList.map((t) => (
                <div
                  key={t.id}
                  className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[#EAB308] text-xs">
                        {"★".repeat(t.rating)}
                      </span>
                      <span className="text-[11px] font-bold text-[#4A6B5D] bg-[#E8EFEA] px-2 py-0.5 rounded">
                        {t.treatment_tag}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#4B5563] italic">
                      "{t.review_text}"
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#E8E4DA] flex items-center justify-between text-xs">
                    <span className="font-bold text-[#1F2937]">
                      {t.author_name}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleEditTestimonialClick(t)}
                        className="text-[#9CA3AF] hover:text-[#4A6B5D]"
                        title="Edit review"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteTestimonial(t)}
                        className="text-[#9CA3AF] hover:text-[#EF4444]"
                        title="Delete review"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: ENQUIRIES INBOX */}
        {activeTab === "enquiries" && (
          <div className="space-y-4" data-testid="admin-enquiries-tab">
            <h2 className="font-serif text-2xl font-bold text-[#1F2937]">
              Contact Form Submissions ({enquiries.length})
            </h2>

            {enquiries.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-[#E8E4DA] text-xs text-[#6B7280]">
                No contact form enquiries yet.
              </div>
            ) : (
              <div className="space-y-3">
                {enquiries.map((enq) => (
                  <div
                    key={enq.id}
                    className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#1F2937] text-sm">
                          {enq.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            enq.status === "CONTACTED"
                              ? "bg-[#D1FAE5] text-[#065F46]"
                              : "bg-[#FEF3C7] text-[#92400E]"
                          }`}
                        >
                          {enq.status}
                        </span>
                      </div>
                      <span className="text-[#9CA3AF]">
                        {new Date(enq.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="text-xs text-[#4B5563] space-y-1">
                      <p>
                        <strong>Phone:</strong>{" "}
                        <a
                          href={`tel:${enq.phone}`}
                          className="text-[#4A6B5D] underline"
                        >
                          {enq.phone}
                        </a>{" "}
                        {enq.email && `• Email: ${enq.email}`}
                      </p>
                      <p className="bg-[#FAF8F4] p-3 rounded-xl border border-[#E8E4DA] italic text-[#1F2937]">
                        "{enq.message}"
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {enq.status !== "CONTACTED" && (
                        <button
                          onClick={() => handleMarkEnquiryContacted(enq.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#D1FAE5] text-[#065F46] text-[10px] font-bold uppercase hover:bg-[#A7F3D0] transition-colors"
                        >
                          Mark Contacted
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteEnquiry(enq)}
                        className="px-3 py-1.5 rounded-lg bg-[#FEF2F2] text-[#991B1B] text-[10px] font-bold uppercase hover:bg-[#FCA5A5] transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        busy={confirmBusy}
        onConfirm={runConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};