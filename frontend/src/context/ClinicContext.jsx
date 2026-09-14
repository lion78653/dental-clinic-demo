import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { CLINIC_CONFIG } from '../config/clinicConfig';

const ClinicContext = createContext(null);

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';
const API = `${BACKEND_URL}/api`;

export const ClinicProvider = ({ children }) => {
  const [clinicInfo, setClinicInfo] = useState({
    name: CLINIC_CONFIG.name,
    doctor_name: CLINIC_CONFIG.doctor_name,
    doctor_title: CLINIC_CONFIG.doctor_title,
    doctor_bio: CLINIC_CONFIG.doctor_bio,
    category: CLINIC_CONFIG.category,
    address: CLINIC_CONFIG.address,
    area: CLINIC_CONFIG.area,
    phone: CLINIC_CONFIG.phone,
    whatsapp: CLINIC_CONFIG.whatsapp,
    email: CLINIC_CONFIG.email,
    rating: CLINIC_CONFIG.rating,
    review_count: CLINIC_CONFIG.review_count,
    instagram: CLINIC_CONFIG.instagram,
    instagram_url: CLINIC_CONFIG.instagram_url,
    linkedin: CLINIC_CONFIG.linkedin,
    google_maps_url: CLINIC_CONFIG.google_maps_url,
    hero_headline: CLINIC_CONFIG.hero_headline,
    hero_subheadline: CLINIC_CONFIG.hero_subheadline,
  });

  const [treatments, setTreatments] = useState([]);
  const [schedule, setSchedule] = useState({
    working_days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    opening_time: "10:00 AM",
    closing_time: "08:00 PM"
  });
  const [loading, setLoading] = useState(true);

  const fetchClinicData = async () => {
    try {
      const [infoRes, treatRes, schedRes] = await Promise.all([
        axios.get(`${API}/clinic-info`),
        axios.get(`${API}/treatments`),
        axios.get(`${API}/schedule/public`)
      ]);
      if (infoRes.data) setClinicInfo(infoRes.data);
      if (treatRes.data) setTreatments(treatRes.data);
      if (schedRes.data) setSchedule(schedRes.data);
    } catch (err) {
      console.error("Error fetching clinic data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClinicData();
  }, []);

  return (
    <ClinicContext.Provider value={{ clinicInfo, treatments, schedule, refreshClinicData: fetchClinicData, loading }}>
      {children}
    </ClinicContext.Provider>
  );
};

export const useClinic = () => useContext(ClinicContext);
