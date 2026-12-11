// =============================================
// Deck Estimator — Password Reset Assistance Page
// =============================================

import React from 'react';
import { Link } from 'react-router-dom';
import mainLogo from '../../../assets/images/Main_Logo_v2.png';
import { DEFAULT_CONTACT_CHANNELS } from '../../../utils/contactChannels';

export default function ResetPasswordPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.brandHeader}>
          <img src={mainLogo} alt="Deck Restoration Plus" style={styles.logo} />
          <h1 style={styles.title}>Password Reset Assistance</h1>
          <p style={styles.subtitle}>
            Automated email password reset is currently unavailable while domain mail is being configured.
          </p>
        </div>

        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            padding: '18px',
            marginBottom: '22px',
            fontSize: '13.5px',
            lineHeight: 1.6,
            color: '#334155',
          }}
        >
          <p style={{ margin: '0 0 12px 0', fontWeight: 600, color: '#0F172A' }}>
            Please contact our support team or your account administrator to reset your password:
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: '#1E293B' }}>
            <div><strong>Email:</strong> {DEFAULT_CONTACT_CHANNELS.supportEmail}</div>
            <div><strong>Toll-Free:</strong> {DEFAULT_CONTACT_CHANNELS.tollFreePhone}</div>
            <div><strong>Office Phone:</strong> {DEFAULT_CONTACT_CHANNELS.supportPhone}</div>
            <div><strong>Hours:</strong> {DEFAULT_CONTACT_CHANNELS.operatingHours}</div>
          </div>
        </div>

        <Link to="/login" style={{ ...styles.btnPrimary, display: 'block', textAlign: 'center', textDecoration: 'none' }}>
          Back to Sign In &rarr;
        </Link>

        <div style={styles.footer}>
          <span style={{ color: '#64748b' }}>Remember your password?</span>{' '}
          <Link to="/login" style={styles.link}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    padding: '24px 16px',
    boxSizing: 'border-box',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  card: {
    width: '100%',
    maxWidth: '460px',
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '36px 32px',
    boxShadow: '0 10px 25px -5px rgba(15, 44, 89, 0.08), 0 8px 10px -6px rgba(15, 44, 89, 0.04)',
    boxSizing: 'border-box',
  },
  brandHeader: {
    textAlign: 'center',
    marginBottom: '24px',
  },
  logo: {
    height: '48px',
    objectFit: 'contain',
    marginBottom: '14px',
  },
  title: {
    fontSize: '22px',
    fontWeight: '800',
    color: '#0F2C59',
    margin: '0 0 6px',
    letterSpacing: '-0.3px',
  },
  subtitle: {
    fontSize: '13px',
    color: '#64748B',
    margin: 0,
    lineHeight: '1.5',
  },
  alertError: {
    display: 'flex',
    alignItems: 'flex-start',
    padding: '12px 14px',
    backgroundColor: '#FEF2F2',
    color: '#991B1B',
    borderRadius: '8px',
    border: '1px solid #FECACA',
    fontSize: '12.5px',
    marginBottom: '18px',
    lineHeight: '1.4',
  },
  successBox: {
    textAlign: 'center',
    padding: '20px 10px',
  },
  successIcon: {
    width: '54px',
    height: '54px',
    borderRadius: '50%',
    backgroundColor: '#D1FAE5',
    color: '#065F46',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '28px',
    fontWeight: '800',
    margin: '0 auto 16px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
  },
  label: {
    fontSize: '12.5px',
    fontWeight: '700',
    color: '#334155',
    marginBottom: '6px',
  },
  hint: {
    fontSize: '11px',
    color: '#64748b',
    marginTop: '4px',
  },
  inputWrap: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    padding: '0 12px',
    height: '42px',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s ease',
  },
  inputIcon: {
    marginRight: '10px',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    fontSize: '13.5px',
    color: '#0F2C59',
  },
  inputPlain: {
    width: '100%',
    padding: '9px 12px',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    fontSize: '12px',
    color: '#0F2C59',
    boxSizing: 'border-box',
    outline: 'none',
  },
  eyeBtn: {
    background: 'none',
    border: 'none',
    color: '#64748b',
    fontSize: '11.5px',
    fontWeight: '700',
    cursor: 'pointer',
    padding: '4px 6px',
  },
  btnPrimary: {
    width: '100%',
    height: '44px',
    backgroundColor: '#034EA2',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 2px 4px rgba(3, 78, 162, 0.25)',
    transition: 'all 0.15s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: '4px',
  },
  footer: {
    marginTop: '24px',
    textAlign: 'center',
    fontSize: '13px',
    paddingTop: '16px',
    borderTop: '1px solid #F1F5F9',
  },
  link: {
    color: '#034EA2',
    fontWeight: '700',
    textDecoration: 'none',
  },
};

