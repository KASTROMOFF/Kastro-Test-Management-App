import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle, XCircle, Percent, Briefcase, Play, Bug, Clock, Sparkles } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { useData } from '../context/DataContext';
import { Status, DefectStatus } from '../types';
import { GoogleGenAI } from "@google/genai";

const Dashboard: React.FC = () => {
  const { state } = useData();
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiSummary, setAiSummary] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const stats = useMemo(() => {
    const allTestCases = state.projects.flatMap(p => p.sections.flatMap(s => s.testCases));
    const total = allTestCases.length;
    const passed = allTestCases.filter(tc => tc.status === Status.Pass).length;
    const failed = allTestCases.filter(tc => tc.status === Status.Fail).length;
    const passRate = total > 0 ? ((passed / (passed + failed)) * 100).toFixed(0) : 0;
    const openDefects = state.defects.filter(d => d.status === DefectStatus.Open || d.status === DefectStatus.InProgress).length;
    return { total, passed, failed, passRate, openDefects };
  }, [state.projects, state.defects]);

  const recentActivity = useMemo(() => {
    const projects = state.projects.map(p => ({ type: 'Project', item: p, date: p.createdAt, icon: Briefcase, link: `/projects/${p.id}`}));
    const testRuns = state.testRuns.map(tr => ({ type: 'Test Run', item: tr, date: tr.createdAt, icon: Play, link: `/test-runs/${tr.id}` }));
    const defects = state.defects.map(d => ({ type: 'Defect', item: d, date: d.createdAt, icon: Bug, link: `/defects` }));

    const allActivity = [...projects, ...testRuns, ...defects];
    return allActivity.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  }, [state.projects, state.testRuns, state.defects]);

  const timeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  }
  
  const generateAiSummary = async () => {
      setIsGenerating(true);
      setIsAiModalOpen(true);
      setAiSummary('');
      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
          const prompt = `
            Generate an executive summary for a QA Lead based on the following data points.
            - Total Projects: ${state.projects.length}
            - Total Test Cases: ${stats.total}
            - Passed Tests: ${stats.passed}
            - Failed Tests: ${stats.failed}
            - Pass Rate: ${stats.passRate}%
            - Active Test Runs: ${state.testRuns.filter(tr => tr.status === 'In Progress').length}
            - Open Defects: ${stats.openDefects}
            
            Analyze this data and provide a concise summary. Highlight key metrics, identify potential risk areas (e.g., low pass rate, high number of open defects), and suggest the overall project health. Format the output in clear markdown.
          `;
          const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 32768 }
            }
          });
          setAiSummary(response.text);
      } catch (error) {
          console.error("AI summary generation failed:", error);
          setAiSummary("Sorry, I was unable to generate a summary at this time.");
      } finally {
          setIsGenerating(false);
      }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-text-primary">Dashboard</h1>
        <Button onClick={generateAiSummary} disabled={isGenerating}>
            <Sparkles size={16} /> {isGenerating ? 'Analyzing...' : 'Generate AI Summary'}
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100">
                <FileText className="w-6 h-6 text-blue-500" />
            </div>
            <div className="mx-5">
              <h4 className="text-2xl font-semibold text-text-primary">{stats.total}</h4>
              <div className="text-text-secondary">Total Test Cases</div>
            </div>
          </div>
        </Card>
        <Card>
           <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100">
                <CheckCircle className="w-6 h-6 text-green-500" />
            </div>
            <div className="mx-5">
              <h4 className="text-2xl font-semibold text-text-primary">{stats.passed}</h4>
              <div className="text-text-secondary">Passed Tests</div>
            </div>
          </div>
        </Card>
        <Card>
           <div className="flex items-center">
            <div className="p-3 rounded-full bg-red-100">
                <XCircle className="w-6 h-6 text-red-500" />
            </div>
            <div className="mx-5">
              <h4 className="text-2xl font-semibold text-text-primary">{stats.failed}</h4>
              <div className="text-text-secondary">Failed Tests</div>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-indigo-100">
                <Percent className="w-6 h-6 text-indigo-500" />
            </div>
            <div className="mx-5">
              <h4 className="text-2xl font-semibold text-text-primary">{stats.passRate}%</h4>
              <div className="text-text-secondary">Pass Rate</div>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-8">
        <Card title="Recent Activity">
            {recentActivity.length > 0 ? (
                <ul className="divide-y divide-gray-200">
                    {recentActivity.map((activity, index) => (
                        <li key={index} className="py-4 flex items-start">
                            <div className="p-2 bg-gray-100 rounded-full mr-4">
                                <activity.icon className="w-5 h-5 text-gray-500" />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm text-text-primary">
                                    <span className="font-semibold">{activity.type} created:</span>{' '}
                                    <Link to={activity.link} className="text-primary hover:underline">
                                        {(activity.item as any).name || (activity.item as any).title}
                                    </Link>
                                </p>
                                <p className="text-xs text-text-secondary flex items-center gap-1 mt-1">
                                    <Clock size={12} /> {timeAgo(activity.date)}
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="text-center py-8 text-text-secondary">
                    <p>No recent activity to display.</p>
                    <p className="text-sm">Activity feed will appear here as you work.</p>
                </div>
            )}
        </Card>
      </div>
       <Modal isOpen={isAiModalOpen} onClose={() => setIsAiModalOpen(false)} title="AI Executive Summary">
          {isGenerating ? (
            <div className="flex flex-col items-center justify-center h-48">
              <Sparkles className="w-12 h-12 text-primary animate-pulse" />
              <p className="mt-4 text-text-secondary">Analyzing data with Gemini Pro...</p>
            </div>
          ) : (
            <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: aiSummary.replace(/\n/g, '<br />') }}></div>
          )}
      </Modal>
    </div>
  );
};

export default Dashboard;