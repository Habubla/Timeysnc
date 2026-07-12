import React from 'react';
import Converter from '../components/TimeConverter/Converter';

export default function ConverterPage() {
  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🔄 Time Converter</h1>
          <p className="page-subtitle">
            Convert any time across multiple time zones instantly
          </p>
        </div>
      </div>
      <Converter />
    </div>
  );
}
