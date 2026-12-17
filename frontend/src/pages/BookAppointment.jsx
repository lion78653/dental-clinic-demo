import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useClinic } from '../context/ClinicContext';
import { ValidatedInput } from '../components/ValidatedInput';
import { validateName, validateMobile, validateMobileStart, validateEmail, validateNotes, validateReference, cleanPastedPhone, LIMITS } from '../lib/validation';
import { 
  Calendar, Clock, CheckCircle2, User, Phone, Mail, FileText, 
  ArrowRight, ArrowLeft, Search, AlertCircle, Sparkles, MessageCircle, Copy, Check
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';
const API = `${BACKEND_URL}/api`;
const MAX_DAYS_AHEAD = 90; // keep equal to MAX_BOOKING_DAYS_AHEAD on the server
const toLocalDateStr = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const BookAppointment = () => {
  const [searchParams] = useSearchParams();
  const preSelectedTreatment = searchParams.get('treatment') || '';
  const { treatments, clinicInfo, schedule } = useClinic();

  // Wizard Steps: 1: Treatment, 2: Date & Slot, 3: Patient Details, 4: Review, 5: Confirmation
  const [step, setStep] = useState(1);

  // Form States
  const [treatment, setTreatment] = useState(preSelectedTreatment || (treatments[0]?.name || 'Dental Check-ups'));
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [patientType, setPatientType] = useState('new');
  const [notes, setNotes] = useState('');

  // Slot Fetching States
  const [slotsData, setSlotsData] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState('');

  // Submission States
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [slotsRefresh, setSlotsRefresh] = useState(0);
  const [lookupShowFormat, setLookupShowFormat] = useState(false);
  const [submitted3, setSubmitted3] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const wizardTopRef = useRef(null);
  const prevStep = useRef(1);

  // Reference Lookup Widget State
  const [lookupRef, setLookupRef] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookingUp, setLookingUp] = useState(false);

  // Set default date to tomorrow or next business day
  useEffect(() => {
    if (preSelectedTreatment) {
      setTreatment(preSelectedTreatment);
    }
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = toLocalDateStr(tomorrow);
    setSelectedDate(dateStr);
  }, [preSelectedTreatment]);

  // Fetch available slots when selectedDate changes
  useEffect(() => {
    if (!selectedDate) return;
    const fetchSlots = async () => {
      setLoadingSlots(true);
      setSlotError('');
      setSelectedTime('');
      try {
        const res = await axios.get(`${API}/appointments/available-slots?date=${selectedDate}`);
        setSlotsData(res.data);
        if (res.data.message && !(res.data.slots || []).some((s) => s.available)) {
          setSlotError(res.data.message);
        }
      } catch (err) {
        setSlotError(err.response?.data?.detail || 'Failed to fetch appointment slots for this date.');
      } finally {
        setLoadingSlots(false);
      }
    };
    fetchSlots();
  }, [selectedDate, slotsRefresh]);

  // Scroll to the first wrong field after a failed "Review Request"
  useEffect(() => {
    if (attempt === 0) return;
    const el = document.querySelector('[data-testid="booking-step-3"] [aria-invalid="true"]');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
    }
  }, [attempt]);

  // Whenever the step changes, bring the top of the booking card into view
  useEffect(() => {
    if (prevStep.current !== step) {
      setLookupError('');
      wizardTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    prevStep.current = step;
  }, [step]);

    const handleNextToDetails = () => {
    if (!treatment) {
      setSlotError('Please select a treatment or reason for visit.');
      return;
    }
    if (!selectedDate || !selectedTime) {
      setSlotError('Please select a valid date and an available time slot.');
      return;
    }
    setStep(3);
  };

  const handleNextToReview = () => {
    const detailsOk =
      !validateName(patientName) && !validateMobile(phone) &&
      !validateEmail(email) && !validateNotes(notes);
    if (!detailsOk) {
      setSubmitted3(true);
      setAttempt((a) => a + 1);
      return;
    }
    setSubmitted3(false);
    setStep(4);
  };

  const handleSubmitBooking = async (e) => {
    if (e) e.preventDefault();
    if (phone.length !== 10) {
      setSubmitError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSubmitting(true);
    setSubmitError('');

    try {
      const payload = {
        patient_name: patientName.trim(),
        phone: `+91 ${phone}`,
        email: email.trim(),
        patient_type: patientType,
        treatment: treatment,
        appointment_date: selectedDate,
        appointment_time: selectedTime,
        notes: notes.trim()
      };

      const res = await axios.post(`${API}/appointments`, payload);
      setBookingResult(res.data);
      setStep(5);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to submit appointment request. Please check slot availability.';
      setSubmitError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (validateReference(lookupRef)) {
      setLookupShowFormat(true); // reveal the red line under the box, no red box
      setLookupError('');
      setLookupResult(null);
      return;
    }
    setLookupShowFormat(false);
    setLookingUp(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await axios.get(`${API}/appointments/lookup/${lookupRef.trim().toUpperCase()}`);
      setLookupResult(res.data);
    } catch (err) {
      setLookupError(err.response?.data?.detail || 'No appointment found with this reference code.');
    } finally {
      setLookingUp(false);
    }
  };

  const copyReference = (ref) => {
    navigator.clipboard.writeText(ref);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  // Min selectable date = today
  const minDateStr = toLocalDateStr(new Date());
  const maxDateStr = toLocalDateStr(new Date(Date.now() + MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12" data-testid="booking-page-container">
      
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">{clinicInfo?.name || 'Your Dental Clinic'} • {clinicInfo?.doctor_name || 'Our Dentist'}</span>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1F2937]">
          Book Your Appointment
        </h1>
        <p className="text-sm sm:text-base text-[#4B5563] max-w-xl mx-auto">
          Choose your treatment, select a real-time available time slot, and submit your request.
        </p>
      </div>

      {/* Wizard Progress Indicator */}
      {step < 5 && (
        <div className="flex items-center justify-between max-w-2xl mx-auto px-2" data-testid="wizard-progress">
          {[
            { num: 1, label: 'Treatment' },
            { num: 2, label: 'Date & Slot' },
            { num: 3, label: 'Your Info' },
            { num: 4, label: 'Review' }
          ].map((s) => (
            <div key={s.num} className="flex flex-col items-center flex-1 relative">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                  step === s.num
                    ? 'bg-[#4A6B5D] text-white shadow-md ring-4 ring-[#4A6B5D]/20'
                    : step > s.num
                    ? 'bg-[#E8EFEA] text-[#2F5243] font-semibold'
                    : 'bg-white border border-[#D5CFBF] text-[#9CA3AF]'
                }`}
              >
                {step > s.num ? '✓' : s.num}
              </div>
              <span className={`text-[11px] font-semibold mt-1.5 ${step >= s.num ? 'text-[#1F2937]' : 'text-[#9CA3AF]'}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* MAIN STEP CARD */}
      <div ref={wizardTopRef} className="scroll-mt-24 bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E4DA] shadow-sm">

        {/* STEP 1: Select Treatment / Reason */}
        {step === 1 && (
          <div className="space-y-6" data-testid="booking-step-1">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">1. Select Treatment / Reason for Visit</h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">Pick from our clinic's verified services.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="treatment-selection-grid">
              {treatments.map((t) => (
                <div
                  key={t.id}
                  data-testid={`select-treatment-${t.slug}`}
                  onClick={() => setTreatment(t.name)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                    treatment === t.name
                      ? 'bg-[#FAF8F4] border-[#4A6B5D] ring-2 ring-[#4A6B5D]/20 shadow-sm'
                      : 'border-[#E8E4DA] hover:border-[#4A6B5D]/40 hover:bg-[#FAF8F4]/50'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center mt-0.5 flex-shrink-0 ${
                    treatment === t.name ? 'border-[#4A6B5D] bg-[#4A6B5D] text-white' : 'border-[#D5CFBF]'
                  }`}>
                    {treatment === t.name && <div className="w-2 h-2 rounded-full bg-white"></div>}
                  </div>
                  <div>
                    <p className="font-serif font-bold text-sm text-[#1F2937]">{t.name}</p>
                    <p className="text-[11px] text-[#6B7280]">{t.category}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="button"
                data-testid="step1-next-btn"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-7 py-3 rounded-xl font-bold text-sm shadow transition-all"
              >
                <span>Continue to Date & Slot</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Select Date & Available Slots */}
        {step === 2 && (
          <div className="space-y-6" data-testid="booking-step-2">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">2. Pick Date & Available Slot</h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Selected Service: <strong className="text-[#4A6B5D]">{treatment}</strong>
              </p>
            </div>

            {/* Date Picker */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#374151]">
                Choose Appointment Date
              </label>
              <input
                type="date"
                min={minDateStr}
                max={maxDateStr}
                data-testid="booking-date-input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full sm:w-80 bg-[#FAF8F4] border border-[#D5CFBF] p-3 rounded-xl text-sm font-semibold text-[#1F2937] focus:ring-2 focus:ring-[#4A6B5D] outline-none"
              />
            </div>

            {/* Time Slot Selector */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#374151]">
                  Available Slots for {selectedDate} ({slotsData?.day || ''})
                </label>
                {slotsData && (
                  <span className="text-xs text-[#4A6B5D] font-bold">
                    {slotsData.available_count} slots open
                  </span>
                )}
              </div>

              {loadingSlots ? (
                <div className="py-8 text-center" data-testid="slots-loading">
                  <div className="w-6 h-6 border-2 border-[#4A6B5D] border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-xs text-[#6B7280] mt-2">Checking clinic slot availability...</p>
                </div>
              ) : slotError ? (
                <div role="alert" className="p-4 sm:p-5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] text-sm sm:text-base flex items-center gap-3" data-testid="slot-error-msg">
                  <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                  <span>{slotError}</span>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5" data-testid="slots-grid">
                  {slotsData?.slots?.map((slotItem) => (
                    <button
                      key={slotItem.time}
                      type="button"
                      disabled={!slotItem.available}
                      data-testid={`time-slot-${slotItem.time.replace(/[: ]/g, '-')}`}
                      onClick={() => setSelectedTime(slotItem.time)}
                      className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all ${
                        selectedTime === slotItem.time
                          ? 'bg-[#4A6B5D] text-white shadow-md ring-2 ring-[#4A6B5D]/30'
                          : slotItem.available
                          ? 'bg-[#FAF8F4] border border-[#D5CFBF] text-[#1F2937] hover:border-[#4A6B5D] hover:bg-[#E8EFEA]'
                          : 'bg-[#F3F4F6] text-[#9CA3AF] border border-[#E5E7EB] cursor-not-allowed line-through opacity-60'
                      }`}
                    >
                      {slotItem.time}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="pt-6 border-t border-[#E8E4DA] flex items-center justify-between">
              <button
                type="button"
                data-testid="step2-back-btn"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B7280] hover:text-[#1F2937]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="button"
                disabled={!selectedTime}
                data-testid="step2-next-btn"
                onClick={handleNextToDetails}
                className={`inline-flex items-center gap-2 px-7 py-3 rounded-xl font-bold text-sm shadow transition-all ${
                  selectedTime
                    ? 'bg-[#4A6B5D] hover:bg-[#3B574B] text-white cursor-pointer'
                    : 'bg-[#D1D5DB] text-white cursor-not-allowed'
                }`}
              >
                <span>Continue to Patient Details</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Patient Details Form */}
        {step === 3 && (
          <div className="space-y-6" data-testid="booking-step-3">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">3. Patient Information</h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Slot: <strong className="text-[#4A6B5D]">{selectedDate} at {selectedTime}</strong>
              </p>
            </div>

            <div className="space-y-4">
              {/* Patient Type */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#374151]">
                  Are you a New or Returning Patient?
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                    <input
                      type="radio"
                      name="patientType"
                      data-testid="patient-type-new"
                      value="new"
                      checked={patientType === 'new'}
                      onChange={() => setPatientType('new')}
                      className="text-[#4A6B5D] focus:ring-[#4A6B5D]"
                    />
                    <span>New Patient</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                    <input
                      type="radio"
                      name="patientType"
                      data-testid="patient-type-existing"
                      value="existing"
                      checked={patientType === 'existing'}
                      onChange={() => setPatientType('existing')}
                      className="text-[#4A6B5D] focus:ring-[#4A6B5D]"
                    />
                    <span>Returning / Existing Patient</span>
                  </label>
                </div>
              </div>

              <ValidatedInput
                id="booking-name"
                testId="patient-name-input"
                label="Patient Full Name *"
                placeholder="e.g. Rahul Sharma"
                autoComplete="name"
                maxLength={LIMITS.name}
                value={patientName}
                onChange={setPatientName}
                validate={validateName}
                forceShow={submitted3}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ValidatedInput
                  id="booking-phone"
                  testId="patient-phone-input"
                  label="Mobile Number * (For Confirmation)"
                  prefix="+91"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="98765 43210"
                  maxLength={10}
                  value={phone}
                  onChange={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
                  onPaste={(e) => {
                    e.preventDefault();
                    setPhone(cleanPastedPhone(e.clipboardData.getData('text')));
                  }}
                  validate={validateMobile}
                  earlyValidate={validateMobileStart}
                  forceShow={submitted3}
                />
                <ValidatedInput
                  id="booking-email"
                  testId="patient-email-input"
                  label="Email Address (Optional)"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="e.g. rahul@example.com"
                  maxLength={LIMITS.email}
                  value={email}
                  onChange={setEmail}
                  validate={(v) => validateEmail(v)}
                  forceShow={submitted3}
                />
              </div>

              <ValidatedInput
                id="booking-notes"
                testId="patient-notes-input"
                as="textarea"
                rows={3}
                label="Notes / Symptoms / Reason for Visit (Optional)"
                placeholder="e.g. Experiencing mild sensitivity on lower right molar..."
                maxLength={LIMITS.notes}
                counter
                value={notes}
                onChange={setNotes}
                validate={validateNotes}
                forceShow={submitted3}
              />
            </div>

            {/* Actions */}
            <div className="pt-6 border-t border-[#E8E4DA] flex items-center justify-between">
              <button
                type="button"
                data-testid="step3-back-btn"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B7280] hover:text-[#1F2937]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="button"
                data-testid="step3-next-btn"
                onClick={handleNextToReview}
                className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-7 py-3 rounded-xl font-bold text-sm shadow transition-all"
              >
                <span>Review Request</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Review Booking */}
        {step === 4 && (
          <div className="space-y-6" data-testid="booking-step-4">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">4. Review & Confirm Booking Request</h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Please verify your appointment details before submitting.
              </p>
            </div>

            <div className="bg-[#FAF8F4] rounded-2xl p-6 border border-[#E8E4DA] space-y-4 text-sm text-[#374151]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#E8E4DA]">
                <div>
                  <span className="text-xs text-[#6B7280] block">Treatment:</span>
                  <span className="font-bold text-[#1F2937]">{treatment}</span>
                </div>
                <div>
                  <span className="text-xs text-[#6B7280] block">Doctor / Clinic:</span>
                  <span className="font-bold text-[#1F2937]">{clinicInfo?.doctor_name || 'Our Dentist'} • {clinicInfo?.name || 'Your Dental Clinic'}</span>
                </div>
                <div>
                  <span className="text-xs text-[#6B7280] block">Date:</span>
                  <span className="font-bold text-[#1F2937]">{selectedDate}</span>
                </div>
                <div>
                  <span className="text-xs text-[#6B7280] block">Time Slot:</span>
                  <span className="font-bold text-[#4A6B5D]">{selectedTime}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs text-[#6B7280] block">Patient Name:</span>
                  <span className="font-bold text-[#1F2937]">{patientName}</span>
                </div>
                <div>
                  <span className="text-xs text-[#6B7280] block">Patient Type:</span>
                  <span className="font-bold text-[#1F2937] uppercase">{patientType} Patient</span>
                </div>
                <div>
                  <span className="text-xs text-[#6B7280] block">Phone Number:</span>
                  <span className="font-bold text-[#1F2937]">{phone}</span>
                </div>
                {email && (
                  <div>
                    <span className="text-xs text-[#6B7280] block">Email:</span>
                    <span className="font-bold text-[#1F2937]">{email}</span>
                  </div>
                )}
              </div>

              {notes && (
                <div className="pt-2 border-t border-[#E8E4DA]">
                  <span className="text-xs text-[#6B7280] block">Notes:</span>
                  <span className="text-xs text-[#4B5563] italic">{notes}</span>
                </div>
              )}
            </div>

            {/* Disclaimer Notice */}
            <div className="p-4 rounded-xl bg-[#E8EFEA] border border-[#C6DDD1] text-[#2F5243] text-xs space-y-1">
              <p className="font-bold">Important Confirmation Notice:</p>
              <p>
                Upon submission, your appointment request will be marked as <strong>PENDING</strong> awaiting direct clinic confirmation. Our clinic staff will review and confirm your reserved time.
              </p>
            </div>

            {submitError && (
              <div
                role="alert"
                className="p-4 sm:p-5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] text-sm sm:text-base flex items-center gap-3"
                data-testid="booking-submit-error"
              >
                <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Actions */}
            <div className="pt-6 border-t border-[#E8E4DA] flex items-center justify-between">
              <button
                type="button"
                data-testid="step4-back-btn"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B7280] hover:text-[#1F2937]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                data-testid="confirm-booking-submit-btn"
                onClick={handleSubmitBooking}
                className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-8 py-3.5 rounded-xl font-bold text-sm shadow transition-all active:scale-95"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Submit Appointment Request</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Confirmation & Reference ID Screen */}
        {step === 5 && bookingResult && (
          <div className="space-y-6 text-center py-4" data-testid="booking-confirmation-screen">
            
            <div className="w-16 h-16 rounded-full bg-[#E8EFEA] text-[#4A6B5D] flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2 max-w-md mx-auto">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Appointment Request Received
              </h2>
              <p className="text-xs sm:text-sm text-[#4B5563]">
                Your booking request for {clinicInfo?.doctor_name || 'our dentist'} at {clinicInfo?.name || 'the clinic'} has been received and is currently:
              </p>
            </div>

            {/* Status Pill - Clearly marked as PENDING as requested */}
            <div className="inline-flex items-center gap-2 bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider" data-testid="appointment-status-badge">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] animate-ping"></span>
              <span>Status: PENDING CLINIC CONFIRMATION</span>
            </div>

            {/* Reference Box */}
            <div className="bg-[#FAF8F4] rounded-2xl p-6 border border-[#E8E4DA] max-w-lg mx-auto space-y-4 text-left">
              <div className="flex items-center justify-between pb-3 border-b border-[#E8E4DA]">
                <div>
                  <span className="text-[11px] uppercase font-bold text-[#6B7280] block">Booking Reference ID</span>
                  <span className="font-mono text-xl font-bold text-[#4A6B5D]" data-testid="confirmation-ref-id">
                    {bookingResult.reference_id}
                  </span>
                </div>
                <button
                  onClick={() => copyReference(bookingResult.reference_id)}
                  data-testid="copy-ref-btn"
                  className="flex items-center gap-1.5 text-xs font-semibold bg-white border border-[#D5CFBF] hover:bg-[#EFECE4] px-3 py-1.5 rounded-lg text-[#1F2937] transition-all"
                >
                  {copiedRef ? <Check className="w-3.5 h-3.5 text-[#4A6B5D]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs text-[#374151]">
                <div>
                  <span className="text-[#6B7280] block">Patient:</span>
                  <span className="font-bold">{bookingResult.appointment.patient_name}</span>
                </div>
                <div>
                  <span className="text-[#6B7280] block">Treatment:</span>
                  <span className="font-bold">{bookingResult.appointment.treatment}</span>
                </div>
                <div>
                  <span className="text-[#6B7280] block">Date:</span>
                  <span className="font-bold">{bookingResult.appointment.appointment_date}</span>
                </div>
                <div>
                  <span className="text-[#6B7280] block">Time Slot:</span>
                  <span className="font-bold text-[#4A6B5D]">{bookingResult.appointment.appointment_time}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello%20Clinic,%20I%20have%20submitted%20an%20appointment%20request%20(Ref:%20${bookingResult.reference_id})%20for%20${encodeURIComponent(bookingResult.appointment.patient_name)}%20for%20${encodeURIComponent(bookingResult.appointment.treatment)}%20on%20${bookingResult.appointment.appointment_date}%20at%20${encodeURIComponent(bookingResult.appointment.appointment_time)}.%20Please%20confirm%20my%20slot.`}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="confirmation-whatsapp-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white px-6 py-3.5 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Notify Clinic via WhatsApp (Instant Request Alert)</span>
              </a>

              <button
                onClick={() => {
                  setPatientName('');
                  setPhone('');
                  setEmail('');
                  setNotes('');
                  setPatientType('new');
                  setSubmitError('');
                  setSubmitted3(false);
                  setSelectedTime('');
                  setBookingResult(null);
                  setSlotsData(null);
                  setSlotsRefresh((n) => n + 1); // forces a fresh slot list for the same date
                  setStep(1);
                }}
                data-testid="book-another-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FAF8F4] border border-[#D5CFBF] hover:bg-[#EFECE4] text-[#1F2937] px-6 py-3.5 rounded-xl font-semibold text-xs sm:text-sm transition-all"
              >
                <span>Book Another Appointment</span>
              </button>
            </div>

          </div>
        )}

      </div>

      {/* REFERENCE LOOKUP WIDGET */}
      <div className="bg-[#FAF8F4] rounded-3xl p-6 sm:p-8 border border-[#E8E4DA] space-y-4" data-testid="reference-lookup-widget">
        <div className="space-y-1">
          <h2 className="font-serif text-lg font-bold text-[#1F2937]">Already Have an Appointment Reference?</h2>
          <p className="text-xs text-[#6B7280]">Enter your Reference ID (e.g. TR-XXXXXXXXXX) to check your real-time status.</p>
        </div>

          <form onSubmit={handleLookup} noValidate className="flex flex-col sm:flex-row sm:items-start gap-3">
                    <div className="flex-1">
            <ValidatedInput
              id="lookup-ref"
              testId="lookup-ref-input"
              label="Reference ID"
              hideLabel
              placeholder="Enter Reference ID..."
              maxLength={13}
              inputClassName="uppercase tracking-wider font-mono"
              value={lookupRef}
              onChange={(v) => {
                setLookupRef(v.toUpperCase().replace(/\s/g, ''));
                setLookupError('');
              }}
              validate={validateReference}
              forceShow={lookupShowFormat}
            />
          </div>
          <button
            type="submit"
            disabled={lookingUp || !lookupRef.trim()}
            data-testid="lookup-submit-btn"
            className="bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-6 py-3 rounded-xl font-semibold text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2"
          >
            {lookingUp ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Search className="w-4 h-4" />}
            <span>Lookup Status</span>
          </button>
        </form>

        {lookupError && (
          <p role="alert" className="text-sm sm:text-base text-[#991B1B] bg-[#FEF2F2] p-4 sm:p-5 rounded-xl border border-[#FCA5A5]" data-testid="lookup-error-msg">
            {lookupError}
          </p>
        )}

        {lookupResult && (
          <div className="p-4 bg-white rounded-xl border border-[#E8E4DA] space-y-2 text-xs text-[#374151]" data-testid="lookup-result-card">
            <div className="flex items-center justify-between pb-2 border-b border-[#E8E4DA]">
              <span className="font-mono font-bold text-[#4A6B5D]">{lookupResult.reference_id}</span>
              <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase ${
                lookupResult.status === 'CONFIRMED' ? 'bg-[#D1FAE5] text-[#065F46]' :
                lookupResult.status === 'COMPLETED' ? 'bg-[#E0E7FF] text-[#3730A3]' :
                lookupResult.status === 'CANCELLED' ? 'bg-[#FEE2E2] text-[#991B1B]' :
                'bg-[#FEF3C7] text-[#92400E]'
              }`}>
                {lookupResult.status}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <p><strong className="text-[#1F2937]">Patient:</strong> {lookupResult.patient_name}</p>
              <p><strong className="text-[#1F2937]">Treatment:</strong> {lookupResult.treatment}</p>
              <p><strong className="text-[#1F2937]">Date:</strong> {lookupResult.appointment_date}</p>
              <p><strong className="text-[#1F2937]">Time:</strong> {lookupResult.appointment_time}</p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
