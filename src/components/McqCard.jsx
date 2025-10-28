import React from 'react';

const McqCard = ({ mcq, index, setEditingMcq, handleDeleteMcq, loadingAction }) => {
    const isCode = mcq.isCode;
    const isVariant = !mcq.is_base;
    const isDeleting = loadingAction === `delete-mcq-${mcq.question_id}`;

    return (
        <div id={`mcq-${index}`} className={`bg-white border rounded-lg shadow-md border-l-4 ${isCode ? 'border-green-500' : 'border-blue-500'} ${isVariant ? 'border-dashed' : ''}`}>
            <div className="p-4 flex justify-between items-center bg-gray-50 border-b">
                <span className="font-bold text-gray-700 bg-gray-200 px-2 py-1 rounded-md text-sm">Q{index + 1} - {mcq.question_key}</span>
                <span className="text-xs font-semibold uppercase text-gray-500 bg-gray-100 px-2 py-1 rounded">{mcq.question_type?.replace(/_/g, ' ')}</span>
                {!mcq.is_base && (
                    <div className="relative group">
                        <span className="cursor-help bg-yellow-200 text-yellow-800 text-xs font-semibold px-2 py-1 rounded-full">Base ℹ️</span>
                        <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-sm rounded-lg p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 pointer-events-none">
                            Base: {mcq.base_question_content || 'N/A'}
                        </div>
                    </div>
                )}
                <div className="flex gap-2">
                    <button className="py-1 px-3 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700" onClick={() => setEditingMcq(JSON.parse(JSON.stringify(mcq)))} disabled={!!loadingAction}>Edit</button>
                    <button className="py-1 px-3 bg-red-600 text-white text-sm font-semibold rounded-md hover:bg-red-700 disabled:bg-red-400" onClick={() => handleDeleteMcq(mcq.question_id)} disabled={!!loadingAction}>
                        {isDeleting ? 'Deleting...' : 'Delete'}
                    </button>
                </div>
            </div>

            <div className="p-4">
                <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-md text-sm">
                    <div className="mb-2">
                        <strong className="text-gray-600">Learning Outcome (Skill): </strong>
                        <span className="text-gray-800">{mcq.skills?.join(', ')}</span>
                    </div>
                    {/* {mcq.language && (
                        <div>
                            <strong className="text-gray-600">Language: </strong>
                            <span className="text-gray-800">{mcq.language}</span>
                        </div>
                    )} */}
                </div>

                <div className="text-gray-800 mb-4">{mcq.question.content}</div>
                {mcq.question.code_snippet && <pre className="bg-gray-900 text-white p-4 rounded-md text-sm overflow-x-auto"><code>{mcq.question.code_snippet}</code></pre>}
                
                <div className="mt-4 space-y-2">
                    {mcq.options.map((opt, i) => (
                        <div key={i} className={`p-2 border rounded-md ${opt.is_correct ? 'border-green-500 bg-green-50 font-bold text-green-800' : 'border-gray-300'}`}>
                            {opt.content}
                        </div>
                    ))}
                </div>

                <div className="mt-4 pt-4 border-t border-dashed">
                    <strong className="text-gray-700">Explanation:</strong>
                    <p className="text-gray-600 mt-1">{mcq.explanation_for_answer.content}</p>
                </div>
                
                <div className="mt-4 pt-4 border-t flex flex-wrap gap-2">
                    {mcq.question.tag_names?.map((tag, i) => <span key={i} className="bg-gray-200 text-gray-700 text-xs font-semibold px-2 py-1 rounded-full">{tag}</span>)}
                </div>
            </div>
        </div>
    );
};

export default McqCard;