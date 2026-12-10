import React, { useState } from 'react';
import axios from 'axios';
import { useClinic } from '../context/ClinicContext';
import { ValidatedInput } from '../components/ValidatedInput';
import { validateName, validateMobile, validateEmail, validateMessage, cleanPastedPhone, LIMITS } from '../lib/validation';
import { MapPin, Phone, MessageCircle, Clock, Mail, CheckCircle2, Send, AlertCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';
const API = `${BACKEND_URL}/api`;

export const Contact = () => {
  const { clinicInfo, schedule } = useClinic();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formOk = !validateName(name) && !validateMobile(phone) && !validateEmail(email) && !validateMessage(message);
    if (!formOk) {
      setSubmitted(true);
      setTimeout(() => document.querySelector('[data-testid="contact-enquiry-form"] [aria-invalid="true"]')?.focus(), 0);
      return;
    }
    setSending(true);
    setErrorMessage('');
    setSentSuccess(false);

    try {
      await axios.post(`${API}/enquiries`, {
        name: name.trim(),
        phone: `+91 ${phone}`,
        email: email.trim(),
        message: message.trim()
      });
      setSentSuccess(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
      setSubmitted(false);
      setFormKey((k) => k + 1);
    } catch (err) {
      const detail = err.response?.data?.detail;
setErrorMessage(
  typeof detail === 'string' && detail
    ? detail
    : 'Failed to send message. Please check the details you entered, or call us.'
);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-16 pb-16" data-testid="contact-page">
      
      {/* Header */}
      <section className="bg-white border-b border-[#E8E4DA] py-12 sm:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">Get in Touch</span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1F2937]">
            Contact {clinicInfo?.name || 'Our Clinic'}
          </h1>
          <p className="text-sm sm:text-base text-[#4B5563] max-w-xl">
            We are here to answer your dental queries and help you arrange your clinic visit in {clinicInfo?.area || 'your area'}.
          </p>
        </div>
      </section>

      {/* Main Grid: Details & Form */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Clinic Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">Clinic Location & Inquiries</h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Feel free to visit, call, or reach out via WhatsApp directly.
              </p>
            </div>

            <div className="space-y-4">
              {/* Address Card */}
              <div className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#E8EFEA] text-[#4A6B5D] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-sm text-[#1F2937]">{clinicInfo?.name || 'Your Dental Clinic'}</p>
                  <p className="text-xs text-[#4B5563] leading-relaxed">
                    {clinicInfo?.address || '[Clinic Address Line, Area, City, State PIN, Country]'}
                  </p>
                  <a
                    href={clinicInfo?.google_maps_url || "https://maps.google.com/?q=Your+Dental+Clinic"}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="contact-get-directions"
                    className="inline-block text-xs font-bold text-[#4A6B5D] hover:underline pt-1"
                  >
                    Open in Google Maps →
                  </a>
                </div>
              </div>

              {/* Phone Card */}
              <div className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#E8EFEA] text-[#4A6B5D] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Phone className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-sm text-[#1F2937]">Phone Inquiries</p>
                  <a
                    href={`tel:${clinicInfo?.phone?.replace(/\s+/g, '') || "0000000000"}`}
                    data-testid="contact-phone-link"
                    className="text-sm font-bold text-[#4A6B5D] hover:underline block"
                  >
                    {clinicInfo?.phone || "+00 00000 00000"}
                  </a>
                  <p className="text-xs text-[#6B7280]">Available during operational hours</p>
                </div>
              </div>

              {/* WhatsApp Card */}
              <div className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#25D366]/10 text-[#128C7E] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MessageCircle className="w-5 h-5 text-[#25D366]" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-sm text-[#1F2937]">WhatsApp Direct</p>
                  <a
                    href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20enquire%20about%20your%20dental%20services.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="contact-whatsapp-link"
                    className="text-xs font-bold text-[#128C7E] hover:underline block"
                  >
                    Message Clinic on WhatsApp →
                  </a>
                </div>
              </div>

              {/* Hours Card */}
              <div className="p-5 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#E8EFEA] text-[#4A6B5D] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-sm text-[#1F2937]">Clinic Hours (Sample Demo)</p>
                  <p className="text-xs text-[#4B5563]">{schedule?.working_days?.length ? `${schedule.working_days[0]} to ${schedule.working_days[schedule.working_days.length - 1]}` : 'Mon to Sat'}: {schedule?.opening_time || '10:00 AM'} – {schedule?.closing_time || '08:00 PM'}</p>
                  <p className="text-[11px] text-[#9CA3AF]">Customizable via Clinic Admin</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E4DA] shadow-sm space-y-6">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">Send an Enquiry</h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Fill out the form below and our team will get back to you shortly.
              </p>
            </div>

            {sentSuccess && (
              <div className="p-4 rounded-xl bg-[#E8EFEA] border border-[#C6DDD1] text-[#2F5243] text-xs flex items-center gap-2" data-testid="enquiry-success-msg">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Thank you! Your enquiry has been sent to the clinic staff.</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2" data-testid="enquiry-error-msg">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form key={formKey} noValidate onSubmit={handleSubmit} className="space-y-4" data-testid="contact-enquiry-form">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ValidatedInput
                  id="enquiry-name"
                  testId="enquiry-name-input"
                  label="Your Name *"
                  placeholder="e.g. Aniket Patel"
                  autoComplete="name"
                  maxLength={LIMITS.name}
                  value={name}
                  onChange={setName}
                  validate={validateName}
                  forceShow={submitted}
                />
                <ValidatedInput
                  id="enquiry-phone"
                  testId="enquiry-phone-input"
                  label="Phone Number *"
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
                  forceShow={submitted}
                />
              </div>

              <ValidatedInput
                id="enquiry-email"
                testId="enquiry-email-input"
                label="Email Address (Optional)"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="e.g. aniket@example.com"
                maxLength={LIMITS.email}
                value={email}
                onChange={setEmail}
                validate={(v) => validateEmail(v)}
                forceShow={submitted}
              />

              <ValidatedInput
                id="enquiry-message"
                testId="enquiry-message-input"
                as="textarea"
                rows={4}
                label="Message / Dental Question *"
                placeholder="How can we help you?"
                maxLength={LIMITS.message}
                counter
                value={message}
                onChange={setMessage}
                validate={validateMessage}
                forceShow={submitted}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#374151]">
                  Email Address (Optional)
                </label>
                <input
                  type="email"
                  data-testid="enquiry-email-input"
                  placeholder="e.g. aniket@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#FAF8F4] border border-[#D5CFBF] p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#4A6B5D]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#374151]">
                  Message / Dental Question *
                </label>
                <textarea
                  rows="4"
                  required
                  data-testid="enquiry-message-input"
                  placeholder="How can we help you?"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-[#FAF8F4] border border-[#D5CFBF] p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#4A6B5D]"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={sending}
                data-testid="enquiry-submit-btn"
                className="w-full bg-[#4A6B5D] hover:bg-[#3B574B] text-white py-3.5 rounded-xl font-bold text-sm shadow transition-all flex items-center justify-center gap-2"
              >
                {sending ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Message to Clinic</span>
                  </>
                )}
              </button>
            </form>
          </div>

        </div>
      </section>

      {/* Embedded Google Map Section */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl overflow-hidden border border-[#E8E4DA] shadow-sm h-[380px] bg-[#EAE7DF]" data-testid="contact-map-frame">
          <iframe
            title="Clinic Location Map"
            src={clinicInfo?.google_maps_embed || "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3784.4!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sYour%20Dental%20Clinic!5e0!3m2!1sen!2sus!4v1710000000000!5m2!1sen!2sus"}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          ></iframe>
        </div>
      </section>

    </div>
  );
};
