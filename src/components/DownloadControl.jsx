import React, { useState, useEffect, useRef } from 'react';
import JSZip from 'https://esm.sh/jszip';
import { saveAs } from 'https://esm.sh/file-saver';
import axios from 'axios';

// --- Helper Functions for Download ---
const transformMcq = (mcq) => ({
  question_id: mcq.question_id,
  question_key: mcq.question_key,
  skills: mcq.skills || [],
  toughness: mcq.toughness || 'EASY',
  question_type: mcq.question_type || 'MULTIPLE_CHOICE',
  question: {
    content: mcq.question?.content || '',
    content_type: 'MARKDOWN',
    tag_names: mcq.question?.tag_names || [],
    multimedia: [],
  },
  options: (mcq.options || []).map(opt => ({
    content: opt.content || '',
    content_type: 'MARKDOWN',
    is_correct: opt.is_correct || false,
    multimedia: [],
  })),
  explanation_for_answer: {
    content: mcq.explanation_for_answer?.content || '',
    content_type: 'MARKDOWN',
  },
});

const transformCodeMcq = (mcq, mainTopicName) => {
    if (mcq.question_type === 'CODE_ANALYSIS_TEXTUAL') {
        const correctOutput = (mcq.options || []).filter(opt => opt.is_correct).map(opt => opt.content);
        return {
            question_key: mcq.question_key,
            question_id: mcq.question_id,
            question_text: mcq.question?.content || '',
            multimedia: [],
            skills: mcq.skills || [],
            toughness: mcq.toughness || 'EASY',
            reference: "",
            question_type: 'CODE_ANALYSIS_TEXTUAL',
            tag_names: mcq.question?.tag_names || [],
            content_type: 'MARKDOWN',
            input_output: [{ input: "", output: correctOutput }],
            code_metadata: [{
                is_editable: false,
                language: mcq.question?.tag_names?.[0] || mainTopicName || 'PYTHON',
                code_data: mcq.question?.code_snippet || '',
                default_code: true
            }],
            explanation_for_answer: {
                content: mcq.explanation_for_answer?.content || '',
                content_type: 'MARKDOWN'
            }
        };
    }

    const correctOptions = (mcq.options || []).filter(opt => opt.is_correct).map(opt => opt.content);
    const wrongOptions = (mcq.options || []).filter(opt => !opt.is_correct).map(opt => opt.content);

    return {
        question_key: mcq.question_key,
        skills: mcq.skills || [],
        toughness: mcq.toughness || 'EASY',
        question_type: 'CODE_ANALYSIS_MULTIPLE_CHOICE',
        explanation_for_answer: {
            content: mcq.explanation_for_answer?.content || '',
            content_type: 'MARKDOWN',
        },
        question_text: mcq.question?.content || '',
        multimedia: [],
        content_type: 'MARKDOWN',
        tag_names: mcq.question?.tag_names || [],
        input_output: [{
            input: "",
            question_id: mcq.question_id,
            wrong_answers: wrongOptions,
            output: correctOptions,
        }],
        code_metadata: [{
            is_editable: false,
            language: mcq.question?.tag_names?.[0] || mainTopicName || 'PYTHON',
            code_data: mcq.question?.code_snippet || '',
            default_code: true
        }]
    };
};

const DownloadControl = ({ selectedTopic, selectedTopicId, loadingAction }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const dropdownRef = useRef(null);
    
    const isButtonDisabled = !selectedTopic || loadingAction || isDownloading;

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleDownload = async (type) => {
        setIsOpen(false);
        if (!selectedTopicId) {
            alert("Download failed: No topic selected.");
            return;
        }

        setIsDownloading(true);
        const API_BASE_URL = 'https://mcq-cocreator-backend.vercel.app'; 
        
        try {
            const response = await axios.get(`${API_BASE_URL}/topics/${selectedTopicId}/mcqs`);
            const allMcqs = response.data.mcqs || [];

            const zip = new JSZip();
            let zipFileName = `${selectedTopic.topic_name}_${type}.zip`;
            const defaultFolder = zip.folder('Default_new');
            const codeFolder = zip.folder('Code Analysis MCQs');

            let standardMcqs = [];
            let codeMcqs = [];

            switch(type) {
                case 'practice-base-all':
                    standardMcqs = allMcqs.filter(q => q.mode === 'practice' && q.is_base === true && q.isCode === false);
                    codeMcqs = allMcqs.filter(q => q.mode === 'practice' && q.is_base === true && q.isCode === true);
                    break;
                case 'practice-variants-all':
                    standardMcqs = allMcqs.filter(q => q.mode === 'practice' && q.is_base === false && q.isCode === false);
                    codeMcqs = allMcqs.filter(q => q.mode === 'practice' && q.is_base === false && q.isCode === true);
                    break;
                case 'practice-all':
                    standardMcqs = allMcqs.filter(q => q.mode === 'practice' && q.isCode === false);
                    codeMcqs = allMcqs.filter(q => q.mode === 'practice' && q.isCode === true);
                    break;
                case 'exam':
                    standardMcqs = allMcqs.filter(q => q.mode === 'exam' && q.isCode === false);
                    codeMcqs = allMcqs.filter(q => q.mode === 'exam' && q.isCode === true);
                    break;
                default:
                    console.warn(`Unknown download type: ${type}`);
            }

            if (standardMcqs.length > 0) {
                defaultFolder.file('mcqs.json', JSON.stringify(standardMcqs.map(transformMcq), null, 2));
            }

            if (codeMcqs.length > 0) {
                codeFolder.file('coding_mcqs.json', JSON.stringify(codeMcqs.map(q => transformCodeMcq(q, selectedTopic.topic_name)), null, 2));
            }

            const content = await zip.generateAsync({ type: 'blob' });
            if (content.size > 22) { // Size of an empty zip file header
                saveAs(content, zipFileName);
            } else {
                alert('No questions found for the selected download criteria.');
            }

        } catch (error) {
            console.error('❌ An error occurred during the download process:', error);
            alert('An error occurred during the download process. Please check the console.');
        } finally {
            setIsDownloading(false);
        }
    };

    const options = [
        { key: 'practice-base-all', label: 'Practice - All Base (MCQ + Code)' },
        { key: 'practice-variants-all', label: 'Practice - All Variants (MCQ + Code)' },
        { key: 'practice-all', label: 'Practice - All (Base + Variants)' },
        { key: 'exam', label: 'Exam - All Base (MCQ + Code)' },
    ];

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                disabled={isButtonDisabled}
                className="inline-flex justify-center py-2 px-4 border border-slate-300 shadow-sm text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 disabled:bg-slate-200 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
                {isDownloading ? 'Downloading...' : 'Download ZIP'}
                <svg className="-mr-1 ml-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
            </button>
            {isOpen && (
                <div className="origin-top-right absolute right-0 mt-2 w-72 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                    <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                        {options.map(option => (
                            <button
                                key={option.key}
                                disabled={!selectedTopicId}
                                onClick={() => handleDownload(option.key)}
                                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 disabled:text-gray-400 disabled:bg-white disabled:cursor-not-allowed"
                                role="menuitem"
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DownloadControl;
