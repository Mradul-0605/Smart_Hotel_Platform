import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PhysicalStructure from './PhysicalStructure';
import Experiences from './Experiences';
import ProviderManager from './PhysicalStructure/ProviderManager';

const Spaces = () => {
  const [tab, setTab] = useState('structure');
  return (
    <div>
      <div className="flex border-b border-gray-200 mb-4">
        <button
          onClick={() => setTab('structure')}
          className={`px-4 py-2 text-sm font-medium transition ${
            tab === 'structure' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Physical Structure
        </button>
        <button
          onClick={() => setTab('experiences')}
          className={`px-4 py-2 text-sm font-medium transition ${
            tab === 'experiences' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Experiences
        </button>
        <button
          onClick={() => setTab('providers')}
          className={`px-4 py-2 text-sm font-medium transition ${
            tab === 'providers' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Providers
        </button>
      </div>
      {tab === 'structure' && <PhysicalStructure />}
      {tab === 'experiences' && <Experiences />}
      {tab === 'providers' && <ProviderManager />}
    </div>
  );
};

export default Spaces;