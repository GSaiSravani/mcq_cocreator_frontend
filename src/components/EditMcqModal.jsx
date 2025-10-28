

import React, { useState, useEffect } from 'react';
import axios from 'axios';
// Optional: For more robust deep comparison, you might install lodash:
// npm install lodash.isequal
// Then uncomment the line below:
// import isEqual from 'lodash.isequal';

// --- Configuration ---
const languageOptions = [
    { id: 71, name: 'Python (3.8.1)' },
    { id: 63, name: 'JavaScript (Node.js 12.14.0)' },
    { id: 62, name: 'Java (OpenJDK 13.0.1)' },
    { id: 54, name: 'C++ (GCC 9.2.0)' },
    { id: 50, name: 'C (GCC 9.2.0)' },
    // Add more languages as needed
];

const languageNameToIdMap = Object.fromEntries(
    languageOptions.map(lang => [lang.name.split(' ')[0].toLowerCase(), lang.id])
);

// --- Helper Functions ---
const getInitialLanguageId = (mcq) => {
    // Prioritize code_metadata if available (Note: Your schema uses tags for lang, adjust if needed)
    // const langFromMeta = mcq?.question?.code_metadata?.[0]?.language?.toLowerCase();
    // if (langFromMeta && languageNameToIdMap[langFromMeta]) {
    //     return languageNameToIdMap[langFromMeta];
    // }

    // Use tags to find language
    const langTag = mcq?.question?.tag_names?.find(tag => languageNameToIdMap[tag.toLowerCase()]);
     if (langTag) {
        return languageNameToIdMap[langTag.toLowerCase()];
    }
    console.warn("Could not determine initial language ID for MCQ, defaulting to Python:", mcq?.question_id);
    return 71; // Default to Python ID
};

// --- Component ---
const EditMcqModal = ({ editingMcq, setEditingMcq, handleUpdateMcq, loadingAction }) => {
    // State
    const [localMcq, setLocalMcq] = useState(null);
    const [originalMcq, setOriginalMcq] = useState(null); // Store original for comparison
    const [isDirty, setIsDirty] = useState(false); // Track if changes were made
    const [executionOutput, setExecutionOutput] = useState(null);
    const [isExecuting, setIsExecuting] = useState(false);
    const [executionError, setExecutionError] = useState('');
    const [selectedLanguageId, setSelectedLanguageId] = useState(languageOptions[0].id);

    // --- Effects ---

    // Initialize state when modal opens or the MCQ to edit changes
    useEffect(() => {
        if (editingMcq) {
            console.log("Modal opened/updated with MCQ:", editingMcq.question_id);
            const mcqCopy = JSON.parse(JSON.stringify(editingMcq)); // Deep copy
            setLocalMcq(mcqCopy);
            setOriginalMcq(JSON.parse(JSON.stringify(editingMcq))); // Store original deep copy
            setIsDirty(false); // Reset dirty state

            // Only set language if it's a code question
            if (mcqCopy.isCode || mcqCopy.question_type?.startsWith('CODE_ANALYSIS')) {
                const initialLangId = getInitialLanguageId(mcqCopy);
                setSelectedLanguageId(initialLangId);
                console.log("Initial Language ID set to:", initialLangId);
            } else {
                 setSelectedLanguageId(languageOptions[0].id); // Default if not code
            }


            // Reset execution state
            setExecutionOutput(null);
            setIsExecuting(false);
            setExecutionError('');
        } else {
            // Clear state when modal closes
            setLocalMcq(null);
            setOriginalMcq(null);
            setIsDirty(false);
        }
    }, [editingMcq]); // Dependency: run when editingMcq changes

    // Check for changes whenever localMcq is updated
    useEffect(() => {
        if (localMcq && originalMcq) {
            // Using JSON.stringify for comparison (simple but sensitive to key order)
            const changed = JSON.stringify(localMcq) !== JSON.stringify(originalMcq);

            // Alternative: Robust deep comparison (requires `npm install lodash.isequal`)
            // const changed = !isEqual(localMcq, originalMcq);

            if (isDirty !== changed) { // Only update state if it actually changes
                 console.log("Dirty state changed:", changed);
                 setIsDirty(changed);
            }
        } else {
            // Ensure dirty is false if localMcq or originalMcq is null
             if (isDirty) {
                 setIsDirty(false);
             }
        }
        // Dependency: run when localMcq or originalMcq changes
    }, [localMcq, originalMcq, isDirty]);

    // --- Event Handlers ---

    // Generic handler for nested state updates
    const handleChange = (path, value) => {
        setLocalMcq(prev => {
            if (!prev) return null; // Safety check

            const keys = path.split('.');
            let temp = JSON.parse(JSON.stringify(prev)); // Deep copy to avoid mutation issues
            let current = temp;

            for (let i = 0; i < keys.length - 1; i++) {
                const key = keys[i];
                if (current[key] === undefined || current[key] === null) {
                    // Check if the next key looks like an array index
                    const nextKeyIsIndex = /^\d+$/.test(keys[i + 1]);
                    current[key] = nextKeyIsIndex ? [] : {};
                }
                current = current[key];

                // Ensure we are working with an object/array before proceeding
                 if (typeof current !== 'object' || current === null) {
                     console.error(`Error updating path "${path}": Intermediate key "${key}" is not an object or array.`);
                     return prev; // Return previous state if path is invalid
                 }
            }

            const finalKey = keys[keys.length - 1];
            current[finalKey] = value;
            return temp;
        });
    };

    // Handler for changing option text content
     const handleOptionContentChange = (index, value) => {
        setLocalMcq(prev => {
            if (!prev) return null;
            // Ensure options array exists and make a copy
            const currentOptions = Array.isArray(prev.options) ? [...prev.options] : [];
            // Ensure the specific option object exists
            if (!currentOptions[index]) {
                currentOptions[index] = { content: '', is_correct: false };
            }
            // Update the content immutably
            currentOptions[index] = { ...currentOptions[index], content: value };
            // Return the updated state
            return { ...prev, options: currentOptions };
        });
    };

    const handleCorrectOptionChange = (selectedIndex) => {
        setLocalMcq(prev => {
            if (!prev) return null;

            const questionType = prev.question_type;
            const isSingleSelect = questionType === 'MULTIPLE_CHOICE' ||
                                   questionType === 'CODE_ANALYSIS_MULTIPLE_CHOICE' || // Treat code MCQ as single select too
                                   questionType === 'CODE_ANALYSIS_TEXTUAL'; // Textual implies single correct answer

            const newOptions = (prev.options || []).map((opt, i) => {
                if (isSingleSelect) {
                    // Radio button behavior: only the selected one is true
                    return { ...opt, is_correct: i === selectedIndex };
                } else {
                    // Checkbox behavior: toggle the selected one, leave others as they are
                    if (i === selectedIndex) {
                        return { ...opt, is_correct: !opt.is_correct }; // Toggle
                    }
                    return opt; // Keep others unchanged
                }
            });

            return { ...prev, options: newOptions };
        });
    };

    // Handler for form submission
    const handleSubmit = (e) => {
        e.preventDefault();
        console.log("Submit clicked. isDirty:", isDirty, "loadingAction:", loadingAction);
        if (isDirty && !loadingAction) {
            console.log("Submitting updated MCQ:", localMcq);
             handleUpdateMcq({ ...localMcq }); // Pass a copy
        } else if (!isDirty) {
            console.log("No changes detected, closing modal.");
            setEditingMcq(null); // Close without saving if no changes
        } else {
             console.log("Submit prevented: Action already in progress.");
        }
    };

    // Handler for code execution API call
    const handleExecuteCode = async () => {
        const codeToExecute = localMcq?.question?.code_snippet;
        const langId = selectedLanguageId;

        if (!codeToExecute) {
            setExecutionError("No code snippet found.");
            return;
        }

        setIsExecuting(true);
        setExecutionError('');
        setExecutionOutput(null);
        console.log(`Executing code with Language ID: ${langId}`);

        try {
            const response = await axios.post('/api/execute-code', {
                source_code: codeToExecute,
                language_id: langId,
            });
            setExecutionOutput(response.data);
            console.log("Execution Result:", response.data);
        } catch (err) {
            console.error("Execution Error Details:", err.response?.data || err.message);
            const errorMessage = err.response?.data?.details?.message || err.response?.data?.error || err.message || 'An unknown error occurred.';
            setExecutionError(`Execution failed: ${errorMessage}`);
            setExecutionOutput(err.response?.data || { error: errorMessage }); // Store error details if available
        } finally {
            setIsExecuting(false);
        }
    };

    // Helper to render code execution output
    const renderExecutionOutput = () => {
        if (!executionOutput) return null;
        let displayOutput = '';
        if (executionOutput.stdout) { displayOutput += `Output (stdout):\n${executionOutput.stdout}\n\n`; }
        if (executionOutput.stderr) { displayOutput += `Error (stderr):\n${executionOutput.stderr}\n\n`; }
        if (executionOutput.compile_output) { displayOutput += `Compile Output:\n${executionOutput.compile_output}\n\n`; }
        if (executionOutput.message) { displayOutput += `Message:\n${executionOutput.message}\n\n`; }
        // If there was an error captured in the catch block but no other output
        if (!displayOutput && executionOutput.error) { displayOutput = `Error: ${executionOutput.error}`;}
        return displayOutput || 'Execution finished, but produced no standard output or error.';
    };

    // --- Render Logic ---

    if (!localMcq) return null; // Don't render if no MCQ is being edited

    // Recalculate based on potentially changed question_type
    const isCodeQuestion = localMcq.isCode || localMcq.question_type?.startsWith('CODE_ANALYSIS');

    return (
        // Modal Backdrop
        <div
            className={`fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50 transition-opacity duration-300 ${editingMcq ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setEditingMcq(null)} // Close modal on backdrop click
        >
            {/* Modal Content */}
            <div
                className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()} // Prevent closing modal when clicking inside content
            >
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Header */}
                    <h2 className="text-xl font-semibold text-gray-800 border-b border-gray-200 pb-3 mb-5">
                        Edit MCQ: <span className="font-mono text-sm text-gray-500">{localMcq.question_id}</span>
                    </h2>

                    {/* --- Question Content & Details --- */}
                    <div className="flex flex-col sm:flex-row gap-5">
                        {/* Question Text */}
                        <div className="flex-1">
                            <label htmlFor={`content-${localMcq.question_id}`} className="block text-sm font-medium text-gray-700 mb-1">Question Content</label>
                            <textarea
                                id={`content-${localMcq.question_id}`}
                                value={localMcq.question?.content || ''}
                                onChange={(e) => handleChange('question.content', e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 mt-1 min-h-[120px] text-sm"
                                required
                            />
                        </div>
                        {/* Metadata */}
                        <div className="sm:w-1/3 space-y-3">
                            {/* --- [NEW] Question Type Dropdown --- */}
                            <div>
                                <label htmlFor={`question-type-${localMcq.question_id}`} className="block text-sm font-medium text-gray-700">Question Type</label>
                                <select
                                    id={`question-type-${localMcq.question_id}`}
                                    value={localMcq.question_type || 'MULTIPLE_CHOICE'} // Default if undefined
                                    onChange={e => handleChange('question_type', e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 mt-1 text-sm"
                                >
                                    <option value="MULTIPLE_CHOICE">MULTIPLE_CHOICE</option>
                                    <option value="MORE_THAN_ONE_MULTIPLE_CHOICE">MORE_THAN_ONE_MULTIPLE_CHOICE</option>
                                    <option value="CODE_ANALYSIS_MULTIPLE_CHOICE">CODE_ANALYSIS_MULTIPLE_CHOICE</option>
                                    <option value="CODE_ANALYSIS_TEXTUAL">CODE_ANALYSIS_TEXTUAL</option>
                                </select>
                             </div>
                             {/* --- END Question Type --- */}

                             <div>
                                <label htmlFor={`toughness-${localMcq.question_id}`} className="block text-sm font-medium text-gray-700">Toughness</label>
                                <select
                                    id={`toughness-${localMcq.question_id}`}
                                    value={localMcq.toughness || 'EASY'}
                                    onChange={e => handleChange('toughness', e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 mt-1 text-sm"
                                >
                                    <option value="EASY">Easy</option>
                                    <option value="MEDIUM">Medium</option>
                                    <option value="HARD">Hard</option>
                                </select>
                             </div>
                             <div>
                                <label htmlFor={`skills-${localMcq.question_id}`} className="block text-sm font-medium text-gray-700">Skills (comma-separated)</label>
                                <input
                                    id={`skills-${localMcq.question_id}`}
                                    type="text"
                                    value={(localMcq.skills || []).join(', ')}
                                    onChange={e => handleChange('skills', e.target.value.split(',').map(s => s.trim()).filter(Boolean))} // Filter out empty strings
                                    className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 mt-1 text-sm"
                                />
                             </div>
                              <div>
                                <label htmlFor={`tags-${localMcq.question_id}`} className="block text-sm font-medium text-gray-700">Tags (comma-separated)</label>
                                <input
                                    id={`tags-${localMcq.question_id}`}
                                    type="text"
                                    value={(localMcq.question?.tag_names || []).join(', ')}
                                    onChange={e => handleChange('question.tag_names', e.target.value.split(',').map(s => s.trim()).filter(Boolean))} // Filter out empty strings
                                    className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 mt-1 text-sm"
                                />
                             </div>
                        </div>
                    </div>
                    {/* --- End Question Content & Details --- */}

                    {/* --- Code Snippet Area + Execution --- */}
                    {isCodeQuestion && (
                        <div className="space-y-3 p-4 border border-gray-200 rounded-md bg-gray-50/50">
                             <h3 className="text-md font-semibold text-gray-700">Code Snippet & Execution</h3>

                             {/* Language Dropdown */}
                             <div className="mb-3">
                                <label htmlFor="code-language-select" className="block text-sm font-medium text-gray-700 mb-1">
                                    Language for Execution:
                                </label>
                                <select
                                    id="code-language-select"
                                    value={selectedLanguageId}
                                    onChange={(e) => setSelectedLanguageId(Number(e.target.value))}
                                    className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                                    disabled={isExecuting}
                                >
                                    {languageOptions.map((lang) => (
                                        <option key={lang.id} value={lang.id}>
                                            {lang.name}
                                        </option>
                                    ))}
                                </select>
                             </div>

                            {/* Code Editor */}
                            <textarea
                                value={localMcq.question?.code_snippet || ''}
                                onChange={(e) => handleChange('question.code_snippet', e.target.value)}
                                className="w-full p-3 border border-gray-300 rounded-md shadow-sm mt-1 min-h-[150px] font-mono text-xs bg-gray-900 text-green-400 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Enter code snippet here..."
                                spellCheck="false"
                            />
                            {/* Run Button */}
                            <button
                                type="button"
                                onClick={handleExecuteCode}
                                disabled={isExecuting || !localMcq.question?.code_snippet} // Also disable if no code
                                className="py-1 px-3 bg-indigo-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-indigo-700 transition duration-150 disabled:bg-indigo-300 disabled:cursor-not-allowed"
                            >
                                {isExecuting ? 'Running...' : 'Run Code'}
                            </button>

                            {/* Execution Output/Error */}
                            {executionError && (
                                <div className="mt-3 p-3 bg-red-100 border border-red-300 text-red-800 rounded-md text-xs shadow-sm">
                                    <p className="font-medium mb-1">Execution Error:</p>
                                    <pre className="whitespace-pre-wrap break-words">{executionError}</pre>
                                </div>
                            )}
                            {executionOutput && !executionError && ( // Show output only if no specific error message is set
                                <div className="mt-3 space-y-2">
                                    <h4 className="text-sm font-semibold text-gray-600">Execution Result:</h4>
                                    <div className={`p-2 rounded border text-xs shadow-sm ${executionOutput.status?.id === 3 ? 'bg-green-50 border-green-200 text-green-800' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}>
                                         <p><strong>Status:</strong> {executionOutput.status?.description || 'N/A'}</p>
                                         {executionOutput.time != null && <p><strong>Time:</strong> {executionOutput.time}s</p>}
                                         {executionOutput.memory != null && <p><strong>Memory:</strong> {executionOutput.memory} KB</p>}
                                    </div>
                                    <pre className="bg-gray-800 text-gray-200 p-3 rounded text-xs whitespace-pre-wrap break-words overflow-x-auto max-h-40 shadow-sm">
                                        <code>{renderExecutionOutput()}</code>
                                    </pre>
                                </div>
                             )}
                        </div>
                    )}
                    {/* --- END Code Snippet Area --- */}

{/* --- Options --- */}
 <div>
     <label className="block text-sm font-medium text-gray-700 mb-2">
         Options ({localMcq.question_type === 'MORE_THAN_ONE_MULTIPLE_CHOICE' ? "Select Correct Answer(s)" : "Select Correct Answer"}) {/* Directly check type here */}
     </label>
     <div className="space-y-3">
         {(localMcq.options || []).map((option, index) => {
             // --- Recalculate inside map for clarity ---
             const isMulti = localMcq.question_type === 'MORE_THAN_ONE_MULTIPLE_CHOICE';
             const inputType = isMulti ? "checkbox" : "radio";
             const inputClass = `mt-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 shrink-0 ${isMulti ? 'rounded' : 'rounded-full'}`;
             // --- End Recalculation ---

             return (
                 <div key={index} className="flex items-start gap-3 p-3 border border-gray-200 rounded-md bg-gray-50/50 shadow-sm">
                     <input
                         type={inputType} // Use calculated type
                         id={`option-correct-${localMcq.question_id}-${index}`}
                         // Use different names for radio vs checkbox groups if needed, though often not required with controlled components
                         name={isMulti ? `correctOption-${localMcq.question_id}-${index}` : `correctOption-${localMcq.question_id}`}
                         checked={option.is_correct === true}
                         onChange={() => handleCorrectOptionChange(index)}
                         className={inputClass} // Use calculated class
                     />
                     <label htmlFor={`option-correct-${localMcq.question_id}-${index}`} className="sr-only">Set option {index + 1} as correct</label>
                     <textarea
                         value={option.content || ''}
                         onChange={(e) => handleOptionContentChange(index, e.target.value)}
                         className="w-full p-2 border border-gray-300 rounded-md shadow-sm text-sm min-h-[60px] focus:ring-blue-500 focus:border-blue-500"
                         placeholder={`Option ${index + 1}`}
                         required
                     />
                 </div>
             );
         })}
     </div>
     {/* Validation hints (updated to directly check type) */}
     {(!localMcq.options || localMcq.options.length < 2) && (<p className="text-xs text-red-600 mt-1">At least two options are required.</p>)}
     {localMcq.question_type !== 'MORE_THAN_ONE_MULTIPLE_CHOICE' && (localMcq.options || []).filter(opt => opt.is_correct === true).length !== 1 && (<p className="text-xs text-red-600 mt-1">Exactly one option must be marked as correct for this question type.</p>)}
     {localMcq.question_type === 'MORE_THAN_ONE_MULTIPLE_CHOICE' && (localMcq.options || []).filter(opt => opt.is_correct === true).length === 0 && (<p className="text-xs text-red-600 mt-1">At least one option must be marked as correct for this question type.</p>)}
 </div>
 {/* --- End Options --- */}


                    {/* --- Explanation --- */}
                    <div>
                        <label htmlFor={`explanation-${localMcq.question_id}`} className="block text-sm font-medium text-gray-700 mb-1">Explanation</label>
                        <textarea
                            id={`explanation-${localMcq.question_id}`}
                            value={localMcq.explanation_for_answer?.content || ''}
                            onChange={(e) => handleChange('explanation_for_answer.content', e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 mt-1 min-h-[100px] text-sm"
                            placeholder="Explain why the correct answer is right..."
                        />
                    </div>
                    {/* --- End Explanation --- */}

                    {/* --- Action Buttons --- */}
                    <div className="flex justify-end gap-3 pt-5 border-t border-gray-200 mt-6">
                        <button
                            type="button"
                            onClick={() => setEditingMcq(null)} // Close modal
                            className="py-2 px-4 bg-gray-500 text-white text-sm font-medium rounded-md shadow-sm hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition duration-150"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!isDirty || !!loadingAction} // Disable if NOT dirty OR if loading
                            className="py-2 px-4 bg-blue-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            {loadingAction === 'update-mcq' ? 'Saving...' : 'Save Changes'}
                        </button>
                        {/* Simple Debug Info - Uncomment if needed */}
                        {/* <span className="text-xs text-gray-400 self-center">Dirty: {isDirty ? 'Yes' : 'No'} | Loading: {loadingAction || 'None'}</span> */}
                    </div>
                    {/* --- End Action Buttons --- */}
                </form>
            </div>
        </div>
    );
};

export default EditMcqModal;