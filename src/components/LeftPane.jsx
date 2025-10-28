import React, { useState, useEffect, useRef } from 'react';
import { FolderIcon, FileIcon, ChevronRight, ChevronDown, TrashIcon } from "./Icons.jsx";

const LeftPane = ({
    subjects, topics, selectedSubjectName, selectedTopic, selectedUnit, handleSubjectSelect,
    handleTopicSelect, handleUnitSelect, newSubjectName, setNewSubjectName, handleCreateSubject,
    newTopicName, setNewTopicName, handleCreateTopic, newUnitName, setNewUnitName, toughness, setToughness,
    readingMaterial, setReadingMaterial, handleGenerateOutcomes, handleDeleteSubject, handleDeleteTopic, loadingAction
}) => {
    const inputStyle = "w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none transition";
    const buttonStyle = "py-2 px-4 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 transition disabled:bg-blue-400 disabled:cursor-not-allowed";
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showNewSubjectInput, setShowNewSubjectInput] = useState(false);
    
    // <-- CHANGED: From 'expandedSubjects' Set to single 'expandedSubject' string/null
    const [expandedSubject, setExpandedSubject] = useState(null); 
    
    const [expandedTopics, setExpandedTopics] = useState(new Set());
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredSubjects = subjects.filter(s => s.subject_name.toLowerCase().includes(searchTerm.toLowerCase()));

    // <-- CHANGED: Updated toggle logic for a single expanded subject
    const toggleSubject = (subjectName) => {
        // If clicking the same subject, collapse it. Otherwise, expand the new one.
        const newExpandedSubject = expandedSubject === subjectName ? null : subjectName;
        setExpandedSubject(newExpandedSubject);

        // Only select the subject if we are expanding it
        if (newExpandedSubject) {
            handleSubjectSelect(subjectName);
        }
    };

    const toggleTopic = (topicId) => {
        const newSet = new Set(expandedTopics);
        if (newSet.has(topicId)) newSet.delete(topicId);
        else newSet.add(topicId);
        setExpandedTopics(newSet);
    };

    // <-- CHANGED: Updated dropdown logic to set the single expanded subject
    const selectSubjectFromDropdown = (name) => {
        handleSubjectSelect(name);
        setExpandedSubject(name); // Directly set this as the expanded subject
        setIsDropdownOpen(false);
        setShowNewSubjectInput(false);
        setSearchTerm('');
    };
    
    const createNewSubjectAction = () => {
        setShowNewSubjectInput(true);
        setIsDropdownOpen(false);
    };

    return (
        <aside className="bg-gray-50 p-4 border-r border-gray-200 overflow-y-auto flex flex-col">
            <h2 className="text-2xl font-bold text-gray-800 border-b-2 border-blue-600 pb-2 mb-4">MCQ CoCreator</h2>
            <div className="relative mb-4" ref={dropdownRef}>
                <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="w-full text-left p-2 border border-gray-300 rounded-md bg-white flex justify-between items-center">
                    <span>{selectedSubjectName || 'Select a Subject'}</span>
                    <ChevronDown />
                </button>
                {isDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
                        <div className="p-2 border-b"><input type="text" placeholder="Search subjects..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputStyle}/></div>
                        <ul>
                            <li onClick={createNewSubjectAction} className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-blue-600 font-semibold">+ Create New Subject</li>
                            {filteredSubjects.map(s => (<li key={s._id} onClick={() => selectSubjectFromDropdown(s.subject_name)} className="px-4 py-2 hover:bg-gray-100 cursor-pointer">{s.subject_name}</li>))}
                        </ul>
                    </div>
                )}
            </div>

            {showNewSubjectInput && (
                <div className="flex gap-2 mb-4 p-2 bg-blue-50 border border-blue-200 rounded-md">
                    <input type="text" value={newSubjectName} onChange={e => setNewSubjectName(e.target.value)} placeholder="New Subject Name" className={inputStyle}/>
                    <button className={buttonStyle} onClick={() => { handleCreateSubject().then(() => setShowNewSubjectInput(false)); }} disabled={!!loadingAction}>
                        {loadingAction === 'create-subject' ? 'Creating...' : 'Create'}
                    </button>
                </div>
            )}

            <div className="flex-grow mt-4 space-y-1">
                {[...subjects].reverse().map(subject => ( // <-- Modified line
                    <div key={subject._id}>
                        <div className={`flex items-center p-2 rounded-md cursor-pointer group ${selectedSubjectName === subject.subject_name ? 'bg-blue-100' : 'hover:bg-gray-100'}`}>
                            <div className="flex items-center flex-grow" onClick={() => toggleSubject(subject.subject_name)}>
                                
                                {/* // <-- CHANGED: Check against the single 'expandedSubject' state */}
                                {expandedSubject === subject.subject_name ? <ChevronDown/> : <ChevronRight/>}
                                
                                <FolderIcon/>
                                <span className="font-semibold text-gray-700">{subject.subject_name}</span>
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); handleDeleteSubject(subject.subject_name); }} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" disabled={!!loadingAction}>
                                {loadingAction === `delete-subject-${subject.subject_name}` ? <span className="text-xs text-red-500">...</span> : <TrashIcon />}
                            </button>
                        </div>
                        
                        {/* // <-- CHANGED: Simplified check. Show topics if this is the expanded subject. */}
                        {expandedSubject === subject.subject_name && (
                            <div className="pl-4 border-l-2 border-gray-200 ml-3">
                                {/* "New Topic" Input and Button */}
                                <div className="flex gap-2 my-2 items-center">
                                    <input type="text" value={newTopicName} onChange={e => setNewTopicName(e.target.value)} placeholder="New Topic Name" className={`${inputStyle} text-sm`}/>
                                    <button onClick={handleCreateTopic} className={`${buttonStyle} text-sm`} disabled={!!loadingAction}>
                                        {loadingAction === 'create-topic' ? 'Adding...' : 'Add'}
                                    </button>
                                </div>

                                {/* Topics List */}
                                {topics.map(topic => (
                                    <div key={topic._id}>
                                        {/* Topic Row (Folder Icon, Name, Delete Button) */}
                                        <div className={`flex items-center p-2 rounded-md cursor-pointer group ${selectedTopic?._id === topic._id ? 'bg-blue-100' : 'hover:bg-gray-100'}`}>
                                            <div className="flex items-center flex-grow" onClick={() => { toggleTopic(topic._id); handleTopicSelect(topic); }}>
                                                {expandedTopics.has(topic._id) ? <ChevronDown/> : <ChevronRight/>}
                                                <FolderIcon/>
                                                <span className="text-gray-600">{topic.topic_name}</span>
                                            </div>
                                            <button onClick={(e) => { e.stopPropagation(); handleDeleteTopic(topic._id); }} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" disabled={!!loadingAction}>
                                                 {loadingAction === `delete-topic-${topic._id}` ? <span className="text-xs text-red-500">...</span> : <TrashIcon />}
                                            </button>
                                        </div>
                                        {/* Units List (Only shown if topic is expanded) */}
                                        {expandedTopics.has(topic._id) && (
                                            <div className="pl-4 border-l-2 border-gray-200 ml-3">
                                                {topic.units?.map(unit => (<div key={unit._id} onClick={() => handleUnitSelect(unit)} className={`flex items-center p-2 rounded-md cursor-pointer ${selectedUnit?._id === unit._id ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}`}><FileIcon/>{unit.unit_name}</div>))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
            
            {selectedTopic && (
                 <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <h3 className="font-bold text-lg mb-2">{selectedUnit ? `Editing: ${selectedUnit.unit_name}` : `New Unit in ${selectedTopic.topic_name}`}</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Unit Name</label>
                            <input type="text" value={selectedUnit ? selectedUnit.unit_name : newUnitName} onChange={e => setNewUnitName(e.target.value)} placeholder="Enter name for new unit" disabled={!!selectedUnit} className={`${inputStyle} disabled:bg-gray-200 disabled:cursor-not-allowed`} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Toughness Level</label>
                            <select value={toughness} onChange={e => setToughness(e.target.value)} className={inputStyle}><option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option></select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Reading Material</label>
                            <textarea value={readingMaterial} onChange={e => setReadingMaterial(e.target.value)} className={`${inputStyle} min-h-[120px]`} />
                        </div>
                        <div className="flex gap-2 flex-wrap">
                            <button className={buttonStyle} onClick={() => handleGenerateOutcomes(false)} disabled={!!loadingAction}>
                                {loadingAction === 'generate-outcomes' ? 'Generating...' : 'Generate Outcomes'}
                            </button>
                            <button className={buttonStyle} onClick={() => handleGenerateOutcomes(true)} disabled={!!loadingAction}>
                                {loadingAction === 'generate-code-outcomes' ? 'Generating...' : 'Generate Code Outcomes'}
                            </button>
                        </div>
                    </div>
                 </div>
            )}
        </aside>
    );
};

export default LeftPane;