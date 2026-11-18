import React from 'react';
import { Droplets, Shield, Cloud, Server, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-slate-400 py-12 px-4 sm:px-6 lg:px-8 mt-auto">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
        {/* Col 1: Brand Info */}
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-aqua-500 text-navy-950 flex items-center justify-center font-bold">
              <Droplets className="w-5 h-5" />
            </div>
            <span className="font-mono font-bold text-lg text-white">NEERTRACE INDIA</span>
          </div>
          <p className="text-sm font-medium text-aqua-400 tracking-wide">
            Every Drop. Every Location. Every Moment.
          </p>
          <p className="text-xs text-slate-400 max-w-md leading-relaxed">
            AI-powered civic infrastructure reliability platform detecting, verifying, tracking, and preventing public drinking-water access failures across Indian urban and rural communities.
          </p>
          <div className="flex items-center gap-2 text-xs text-slate-400 pt-2">
            <span className="px-2 py-0.5 rounded bg-navy-800 border border-navy-700 text-slate-300 font-mono">
              Pilot: Mysuru, Karnataka
            </span>
            <span className="px-2 py-0.5 rounded bg-navy-800 border border-navy-700 text-slate-300">
              Wards 1–15
            </span>
          </div>
        </div>

        {/* Col 2: Hackathon & Cloud Stack */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Cloud & AI Architecture</h4>
          <ul className="text-xs space-y-1.5">
            <li className="flex items-center gap-1.5 text-slate-300">
              <Cloud className="w-3.5 h-3.5 text-aqua-400" />
              <span>AWS Serverless (Lambda, DynamoDB)</span>
            </li>
            <li className="flex items-center gap-1.5 text-slate-300">
              <Server className="w-3.5 h-3.5 text-aqua-400" />
              <span>Amazon S3 Presigned Evidence Storage</span>
            </li>
            <li className="flex items-center gap-1.5 text-slate-300">
              <Shield className="w-3.5 h-3.5 text-aqua-400" />
              <span>Amazon Cognito & JWT RBAC</span>
            </li>
            <li className="flex items-center gap-1.5 text-slate-300">
              <Droplets className="w-3.5 h-3.5 text-aqua-400" />
              <span>NRIE Multi-Signal Corroborator</span>
            </li>
          </ul>
        </div>

        {/* Col 3: Competition & Rules */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Techfest 2026–27</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Campus to Cloud Hackathon sponsored by AWS.
          </p>
          <div className="pt-2 text-xs space-y-1 text-slate-400">
            <div>• Transparent Mathematical Scoring</div>
            <div>• Multi-Signal Citizen Corroboration</div>
            <div>• Physical Restoration Proof Engine</div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-navy-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
        <div>
          © 2026 NEERTRACE INDIA. All rights reserved. Transparent Data Integrity Framework.
        </div>
        <div className="flex items-center gap-4">
          <span>OpenStreetMap Overpass Compliant</span>
          <span>•</span>
          <span>BIS 10500 Guidelines</span>
          <span>•</span>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-aqua-400 flex items-center gap-1"
          >
            GitHub Repository <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </footer>
  );
};
