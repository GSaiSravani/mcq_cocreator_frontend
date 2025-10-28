// In src/components/MiddlePane.js

import React, { useState, useEffect, useRef } from 'react';
import McqCard from './McqCard';
import JSZip from 'https://esm.sh/jszip';
import saveAs from 'https://esm.sh/file-saver';

const CREATE_NEW_TOPIC_VALUE = 'CREATE_NEW';

// ... (transformMcq function remains the same)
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

// ... (transformCodeMcq function remains the same)
const transformCodeMcq = (mcq, mainTopicName) => {
    if (mcq.question_type === 'CODE_ANALYSIS_TEXTUAL') {
    const correctOutput = (mcq.options || [])
            .filter(opt => opt.is_correct)
            .map(opt => opt.content);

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
            input_output: [{
                input: "",
                output: correctOutput
            }],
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

// ... (DownloadControl component remains the same)
const DownloadControl = ({ selectedTopic, selectedTopicId, selectedSubjectName, loadingAction }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const dropdownRef = useRef(null);

    const isButtonDisabled = !selectedTopic || !!loadingAction || isDownloading;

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
        if (!selectedTopic || !selectedSubjectName) {
            alert("Download failed: No topic or subject selected.");
            return;
        }

        setIsDownloading(true);
        const API_BASE_URL = 'https://mcq-cocreator-backend.vercel.app';

        try {
            const allMcqs = [];
            const topicName = selectedTopic.topic_name;
            const units = selectedTopic.units || [];

            if (units.length === 0) {
                 alert('This topic has no units to download.');
                 setIsDownloading(false);
                 return;
            }

            for (const unit of units) {
                try {
                    const params = new URLSearchParams({
                        subjectName: selectedSubjectName,
                        topicName: topicName,
                        unitName: unit.unit_name
                    });
                    const response = await fetch(`${API_BASE_URL}/unit?${params.toString()}`);
                    if (!response.ok) {
                        console.warn(`Failed to fetch unit ${unit.unit_name}: ${response.statusText}`);
                        continue;
                    }
                    const unitData = await response.json();
                    if (unitData.mcqs && unitData.mcqs.length > 0) {
                        allMcqs.push(...unitData.mcqs);
                    }
                } catch (unitError) {
                    console.error(`Error fetching unit ${unit.unit_name}:`, unitError);
                }
            }

            const zip = new JSZip();
            let zipFileName = `${selectedTopic.topic_name}_${type}.zip`;
            //const defaultFolder = zip.folder('Default_new');
            //const codeFolder = zip.folder('Code Analysis MCQs');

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

            // --- MODIFIED: Create folders conditionally ---
            if (standardMcqs.length > 0) {
                const defaultFolder = zip.folder('Default_new'); // Create folder only if needed
                defaultFolder.file('mcqs.json', JSON.stringify(standardMcqs.map(transformMcq), null, 2));
            }

            if (codeMcqs.length > 0) {
                const codeFolder = zip.folder('Code Analysis MCQs'); // Create folder only if needed
                codeFolder.file('coding_mcqs.json', JSON.stringify(codeMcqs.map(q => transformCodeMcq(q, selectedTopic.topic_name)), null, 2));
            }
            // --- END MODIFIED ---

            // if (standardMcqs.length > 0) {
            //     defaultFolder.file('mcqs.json', JSON.stringify(standardMcqs.map(transformMcq), null, 2));
            // }

            // if (codeMcqs.length > 0) {
            //     codeFolder.file('coding_mcqs.json', JSON.stringify(codeMcqs.map(q => transformCodeMcq(q, selectedTopic.topic_name)), null, 2));
            // }

            const content = await zip.generateAsync({ type: 'blob' });

            // if (content.size > 22) {
            //     saveAs(content, zipFileName);
            // } else {
            //     alert('No questions found for the selected download criteria.');
            // }

            if (Object.keys(zip.files).length > 0) {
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


const MiddlePane = ({
    selectedTopic,
    selectedTopicId,
    selectedSubjectName,
    learningOutcomes,
    codeLearningOutcomes,
    showMcqOutcomes,
    setShowMcqOutcomes,
    showCodeOutcomes,
    setShowCodeOutcomes,
    handleRemoveOutcome,
    handleGenerateQuestions,
    unitData,
    filteredMcqs,
    filter,
    setFilter,
    handleDeleteUnit,
    handleDeleteByFilter,
    numVariants,
    setNumVariants,
    handleGenerateVariants,
    setEditingMcq,
    handleDeleteMcq,
    loadingAction
}) => {
    const secondaryButtonStyle = "py-2 px-4 bg-gray-600 text-white font-semibold rounded-md hover:bg-gray-700 transition disabled:bg-gray-400";

    return (
        <main className="bg-slate-100 p-5 overflow-y-auto">
            {!selectedTopic ? (
                <div className="flex h-full items-center justify-center"><p className="text-gray-500">Select a Subject and Topic from the left pane to begin.</p></div>
            ) : (
            <div className="bg-white p-6 rounded-lg shadow-sm min-h-full">
                {/* Learning outcomes section */}
                {(learningOutcomes.length > 0 || codeLearningOutcomes.length > 0) && (
                <div className="mb-6 border-b border-gray-200 pb-6">
                    {learningOutcomes.length > 0 && (<div>
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="text-lg font-semibold text-gray-700">Generated Standard Outcomes</h4>
                            <button className={secondaryButtonStyle} onClick={() => setShowMcqOutcomes(!showMcqOutcomes)}>{showMcqOutcomes ? 'Hide' : 'Show'}</button>
                        </div>
                        {showMcqOutcomes && (<>
                            <ul className="space-y-2 pl-5 list-disc list-inside mb-4">{learningOutcomes.map((lo, i) => (<li key={`lo-${i}`} className="flex justify-between items-center bg-blue-50 p-2 rounded-md"><span>{lo}</span><button className="text-red-500 hover:text-red-700 font-bold text-2xl ml-4" onClick={() => handleRemoveOutcome(i, false)}>×</button></li>))}</ul>
                            <div className="flex gap-2">
                                <button
                                    className={secondaryButtonStyle}
                                    // <-- MODIFIED: Pass 'practice-base' as the target filter
                                    onClick={() => handleGenerateQuestions('practice', false, 'practice-base')}
                                    disabled={!!loadingAction}
                                >
                                    {loadingAction === 'generate-questions-practice-false' ? 'Generating...' : 'Generate Practice Questions'}
                                </button>
                                <button
                                    className={secondaryButtonStyle}
                                    // <-- MODIFIED: Pass 'exam-mcq' as the target filter
                                    onClick={() => handleGenerateQuestions('exam', false, 'exam-mcq')}
                                    disabled={!!loadingAction}
                                >
                                    {loadingAction === 'generate-questions-exam-false' ? 'Generating...' : 'Generate Exam Questions'}
                                </button>
                            </div>
                        </>)}
                    </div>)}
                    {codeLearningOutcomes.length > 0 && (<div className="mt-6">
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="text-lg font-semibold text-gray-700">Generated Code Outcomes</h4>
                            <button className={secondaryButtonStyle} onClick={() => setShowCodeOutcomes(!showCodeOutcomes)}>{showCodeOutcomes ? 'Hide' : 'Show'}</button>
                        </div>
                       {showCodeOutcomes && (<>
                            <ul className="space-y-2 pl-5 list-disc list-inside mb-4">{codeLearningOutcomes.map((lo, i) => (<li key={`clo-${i}`} className="flex justify-between items-center bg-blue-50 p-2 rounded-md"><span>{lo}</span><button className="text-red-500 hover:text-red-700 font-bold text-2xl ml-4" onClick={() => handleRemoveOutcome(i, true)}>×</button></li>))}</ul>
                            <div className="flex gap-2">
                                <button
                                    className={secondaryButtonStyle}
                                    // <-- MODIFIED: Pass 'code-base' as the target filter
                                    onClick={() => handleGenerateQuestions('practice', true, 'code-base')}
                                    disabled={!!loadingAction}
                                >
                                    {loadingAction === 'generate-questions-practice-true' ? 'Generating...' : 'Generate Practice Code MCQs'}
                                </button>
                                <button
                                    className={secondaryButtonStyle}
                                    // <-- MODIFIED: Pass 'exam-code' as the target filter
                                    onClick={() => handleGenerateQuestions('exam', true, 'exam-code')}
                                    disabled={!!loadingAction}
                                >
                                    {loadingAction === 'generate-questions-exam-true' ? 'Generating...' : 'Generate Exam Code MCQs'}
                                </button>
                            </div>
                       </>)}
                    </div>)}
                </div>)}

                {unitData ? (
                    <div className="space-y-4">
                        <div className="flex justify-between items-center flex-wrap gap-4 p-4 border-b-2 border-gray-300">
                            <h4 className="text-xl font-bold text-gray-800">Questions for: {unitData.unit_name} ({filteredMcqs.length})</h4>

                            <div className="flex items-center gap-2">
                                <select value={filter} onChange={e => setFilter(e.target.value)} className="p-2 border border-gray-300 rounded-md">
                                    <option value="all">All</option>
                                    <optgroup label="Combined Views">
                                        <option value="practice-base-all">Practice - All Base (MCQ + Code)</option>
                                        <option value="practice-variants-all">Practice - All Variants (MCQ + Code)</option>
                                        <option value="practice-all">Practice (Base + Variants)</option>
                                        <option value="exam">Exam - All Base (MCQ + Code)</option>
                                    </optgroup>
                                    <optgroup label="Individual Filters">
                                        <option value="practice-base">Practice Mcq - Base</option>
                                        <option value="practice-variants">Practice Mcq - Variants</option>
                                        <option value="code-base">Practice Code - Base</option>
                                        <option value="code-variants">Practice Code - Variants</option>
                                        <option value="exam-mcq">Exam - Mcq</option>
                                        <option value="exam-code">Exam - Code</option>
                                    </optgroup>
                                </select>

                                <DownloadControl
                                    selectedTopic={selectedTopic}
                                    selectedTopicId={selectedTopicId}
                                    selectedSubjectName={selectedSubjectName}
                                    loadingAction={loadingAction}
                                />

                                {filter !== 'all' && <button className="py-2 px-4 bg-red-600 text-white font-semibold rounded-md hover:bg-red-700 transition disabled:bg-red-400" onClick={handleDeleteByFilter} disabled={!!loadingAction}>
                                    {loadingAction === 'delete-by-filter' ? 'Deleting...' : 'Delete Filtered'}
                                    </button>}
                                {filter === 'all' && <button className="py-2 px-4 bg-red-600 text-white font-semibold rounded-md hover:bg-red-700 transition disabled:bg-red-400" onClick={handleDeleteUnit} disabled={!!loadingAction}>
                                    {loadingAction === 'delete-unit' ? 'Deleting...' : 'Delete Unit'}
                                    </button>}
                            </div>
                        </div>

                        {/* Variant generator */}
                        {(filter === 'practice-base' || filter === 'code-base') && (
                            <div className="flex justify-between items-center flex-wrap gap-4 p-4 bg-slate-50 rounded-md border">
                                <div className="flex items-center gap-2">
                                    <label htmlFor="num-variants" className="text-sm font-medium text-gray-700">Variants to Generate:</label>
                                    <input type="number" id="num-variants" value={numVariants} onChange={e => setNumVariants(e.target.value)} min="1" className="w-16 p-2 border border-gray-300 rounded-md" />
                                </div>
                                <button
                                    className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 transition disabled:bg-blue-400"
                                    // <-- MODIFIED: This logic is a bit more complex
                                    onClick={() => {
                                        const isCode = (filter === 'code-base');
                                        // Determine the target filter based on the current filter
                                        const targetFilter = isCode ? 'code-variants' : 'practice-variants';
                                        handleGenerateVariants(isCode, targetFilter);
                                    }}
                                    disabled={!!loadingAction}
                                >
                                    {loadingAction === 'generate-variants' ? 'Generating...' : `Generate ${filter === 'code-base' ? 'Code' : 'Standard'} Variants`}
                                </button>
                            </div>
                        )}

                        {/* MCQ List */}
                        {filteredMcqs.length > 0 ? (
                            filteredMcqs.map((mcq, index) => (<McqCard key={mcq.question_id} mcq={mcq} index={index} setEditingMcq={setEditingMcq} handleDeleteMcq={handleDeleteMcq} loadingAction={loadingAction} />))
                        ) : (
                            <p className="text-center text-gray-500 mt-8">No questions match the current filter.</p>
                        )}
                    </div>
                ) : (
                     (learningOutcomes.length === 0 && codeLearningOutcomes.length === 0) &&
                     <p className="text-center text-gray-500 mt-8">Select an existing unit or generate outcomes for a new one.</p>
                )}
            </div>)}
        </main>
    );
};

export default MiddlePane;