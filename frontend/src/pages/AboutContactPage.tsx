import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Lock,
  Mail,
  Send,
  Server,
  Shield,
  Target,
} from 'lucide-react';
import { api } from '../services/api';

const AWS_STACK = [
  {
    name: 'Amazon S3 + CloudFront',
    role: 'Global static hosting, HTTPS & edge caching for the React SPA',
    icon: Cloud,
  },
  {
    name: 'Amazon API Gateway + AWS Lambda',
    role: 'Serverless REST API & TypeScript business logic handlers',
    icon: Server,
  },
  {
    name: 'Amazon DynamoDB',
    role: 'Low-latency NoSQL storage for opportunities, bookmarks & profiles',
    icon: Database,
  },
  {
    name: 'Amazon Cognito + CloudWatch',
    role: 'Student/Admin JWT authentication & structured observability',
    icon: Lock,
  },
];

export function AboutContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.submitContact({ name, email, subject, message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit feedback.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Mission Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700">
          <Target className="h-3.5 w-3.5" />
          Our Mission
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Empowering Students to Discover Opportunities in One Place
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          College students often miss life-changing internships, hackathons,
          workshops, certifications, and scholarships simply because announcements
          are scattered across dozens of platforms. CampusConnect brings verified
          opportunities into a single, fast, student-first hub.
        </p>
      </section>

      {/* AWS Architecture Section */}
      <section className="mt-14">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900">
            Built on AWS Serverless Architecture
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Designed for high availability, automatic scaling, and zero idle server
            costs.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {AWS_STACK.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.name} className="cc-card p-5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  {item.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.role}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Contact / Feedback Form */}
      <section className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-5">
        <div className="cc-card p-6 lg:col-span-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Mail className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Contact & Feedback
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Know of an upcoming hackathon, scholarship, or internship that should
            be featured? Have feedback on filters or features? Send us a message!
          </p>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-brand-600" />
              All submitted listings are verified by CampusConnect Admins before
              publishing.
            </div>
          </div>
        </div>

        <div className="cc-card p-6 sm:p-8 lg:col-span-3">
          {submitted ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                Message Received!
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-slate-600">
                Thank you for reaching out to CampusConnect. Your submission has
                been logged for review.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="cc-btn-secondary mt-5"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                Send Feedback or Suggest an Opportunity
              </h3>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="cc-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@university.edu"
                    className="cc-input"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Suggesting a Summer Hackathon / General Feedback"
                  className="cc-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details, links, or feedback..."
                  className="cc-input"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="cc-btn-primary px-6 py-2.5"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
