import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import LeftPane from "./components/LeftPane";
import MiddlePane from "./components/MiddlePane";
import RightPane from "./components/RightPane";
import EditMcqModal from "./components/EditMcqModal";
// --- ADD ALLOTMENT IMPORTS ---
import { Allotment } from "allotment";
import "allotment/dist/style.css"; // Import CSS here or in main.jsx

const API_BASE_URL = "https://mcq-cocreator-backend.vercel.app";

function App() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedSubjectName, setSelectedSubjectName] = useState("");
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [unitData, setUnitData] = useState(null);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newTopicName, setNewTopicName] = useState("");
  const [newUnitName, setNewUnitName] = useState("");
  const [readingMaterial, setReadingMaterial] = useState("");
  const [toughness, setToughness] = useState("MEDIUM");
  const [learningOutcomes, setLearningOutcomes] = useState([]);
  const [codeLearningOutcomes, setCodeLearningOutcomes] = useState([]);
  const [loadingAction, setLoadingAction] = useState(null);
  const [filter, setFilter] = useState("all");
  const [filteredMcqs, setFilteredMcqs] = useState([]);
  const [editingMcq, setEditingMcq] = useState(null);
  const [showMcqOutcomes, setShowMcqOutcomes] = useState(true);
  const [showCodeOutcomes, setShowCodeOutcomes] = useState(true);
  const [numVariants, setNumVariants] = useState(5);

  // --- ADDED STATE ---
  const [isLeftPaneVisible, setIsLeftPaneVisible] = useState(true);
  const [isRightPaneVisible, setIsRightPaneVisible] = useState(true);
  // --- END ADDED STATE ---
  // --- ADD TOGGLE FUNCTIONS ---
  const toggleLeftPane = () => setIsLeftPaneVisible(!isLeftPaneVisible);
  const toggleRightPane = () => setIsRightPaneVisible(!isRightPaneVisible);
  // --- END TOGGLE FUNCTIONS ---

  const fetchSubjects = useCallback(async () => {
    setLoadingAction("fetch-subjects");
    try {
      const response = await axios.get(`${API_BASE_URL}/subjects`);
      setSubjects(response.data);
    } catch (error) {
      console.error("Error fetching subjects:", error);
    } finally {
      setLoadingAction(null);
    }
  }, []);

  const fetchTopicsForSubject = useCallback(async (subjectName) => {
    setLoadingAction("fetch-topics");
    try {
      const response = await axios.get(
        `${API_BASE_URL}/subjects/${subjectName}/topics`
      );
      setTopics(response.data);
    } catch (error) {
      console.error("Error fetching topics:", error);
      setTopics([]);
    } finally {
      setLoadingAction(null);
    }
  }, []);

  const fetchUnitDetails = async (subjectName, topicName, unitName) => {
    setLoadingAction("fetch-unit");
    try {
      const params = { subjectName, topicName, unitName };
      const response = await axios.get(`${API_BASE_URL}/unit`, { params });
      setUnitData(response.data);
      setReadingMaterial(response.data.readingMaterial || "");
      setNewUnitName(response.data.unit_name || "");
      setLearningOutcomes([]);
      setCodeLearningOutcomes([]);
    } catch (error) {
      console.error("Error fetching unit details:", error);
      // Optionally reset unitData if fetch fails
      // setUnitData(null);
      // setReadingMaterial("");
      // setNewUnitName("");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSubjectSelect = async (subjectName) => {
    setSelectedSubjectName(subjectName);
    setTopics([]);
    setSelectedTopic(null);
    setSelectedUnit(null);
    setUnitData(null); // Clear unit data when subject changes
    setFilteredMcqs([]); // Clear filtered mcqs
    if (subjectName) {
      await fetchTopicsForSubject(subjectName);
    }
  };

  const handleTopicSelect = (topic) => {
    setSelectedUnit(null);
    setUnitData(null); // Clear unit data when topic changes
    setNewUnitName("");
    setReadingMaterial("");
    setLearningOutcomes([]);
    setCodeLearningOutcomes([]);
    setSelectedTopic(topic);
    setFilteredMcqs([]); // Clear filtered mcqs
    setFilter("all"); // Reset filter
  };

  const handleUnitSelect = (unit) => {
    setSelectedUnit(unit);
    setFilter("all"); // Reset filter when selecting a new unit
    fetchUnitDetails(
      selectedSubjectName,
      selectedTopic.topic_name,
      unit.unit_name
    );
  };

  const handleRemoveOutcome = (indexToRemove, isCode = false) => {
    if (isCode) {
      setCodeLearningOutcomes((prevOutcomes) =>
        prevOutcomes.filter((_, index) => index !== indexToRemove)
      );
    } else {
      setLearningOutcomes((prevOutcomes) =>
        prevOutcomes.filter((_, index) => index !== indexToRemove)
      );
    }
  };

  const handleCreateSubject = async () => {
    if (!newSubjectName.trim()) return;
    setLoadingAction("create-subject");
    try {
      await axios.post(`${API_BASE_URL}/subjects`, {
        subject_name: newSubjectName,
      });
      setNewSubjectName("");
      await fetchSubjects(); // Refresh subject list
      // Optionally select the newly created subject
      // handleSubjectSelect(newSubjectName);
    } catch (error) {
      alert(error.response?.data?.error || "Failed to create subject.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCreateTopic = async () => {
    if (!newTopicName.trim() || !selectedSubjectName) return;
    setLoadingAction("create-topic");
    try {
      await axios.post(`${API_BASE_URL}/topics`, {
        subjectName: selectedSubjectName,
        topic_name: newTopicName,
      });
      setNewTopicName("");
      await fetchTopicsForSubject(selectedSubjectName); // Refresh topic list
    } catch (error) {
      alert(error.response?.data?.error || "Failed to create topic.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDeleteSubject = async (subjectName) => {
    if (
      window.confirm(
        `Are you sure you want to delete the subject "${subjectName}" and all its contents? This action is permanent.`
      ) === false
    )
      return;
    setLoadingAction(`delete-subject-${subjectName}`);
    try {
      await axios.delete(
        `${API_BASE_URL}/subjects/${encodeURIComponent(subjectName)}`
      );
      // Reset selection if the deleted subject was selected
      if (selectedSubjectName === subjectName) {
        setSelectedSubjectName("");
        setSelectedTopic(null);
        setTopics([]);
        setUnitData(null);
        setFilteredMcqs([]);
      }
      await fetchSubjects(); // Refresh subject list
    } catch (error) {
      console.error("Error deleting subject:", error);
      alert(error.response?.data?.error || "Failed to delete subject.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDeleteTopic = async (topicId) => {
    if (
      window.confirm(
        `Are you sure you want to delete this topic and all its units? This action is permanent.`
      ) === false
    )
      return;
    setLoadingAction(`delete-topic-${topicId}`);
    try {
      await axios.delete(`${API_BASE_URL}/topics/${topicId}`);
      // Reset selection if the deleted topic was selected
      if (selectedTopic?._id === topicId) {
        setSelectedTopic(null);
        setUnitData(null);
        setSelectedUnit(null);
        setFilteredMcqs([]);
      }
      await fetchTopicsForSubject(selectedSubjectName); // Refresh topic list
    } catch (error) {
      console.error("Error deleting topic:", error);
      alert(error.response?.data?.error || "Failed to delete topic.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleGenerateOutcomes = async (isCode = false) => {
    if (!readingMaterial.trim()) return alert("Reading material is required.");
    const action = isCode ? "generate-code-outcomes" : "generate-outcomes";
    setLoadingAction(action);
    try {
      const endpoint = isCode
        ? "/generate-code-outcomes"
        : "/generate-learning-outcomes";
      const response = await axios.post(`${API_BASE_URL}${endpoint}`, {
        readingMaterial,
      });
      if (isCode) {
        setCodeLearningOutcomes(response.data.learning_outcomes || []); // Ensure it's an array
        setShowCodeOutcomes(true);
      } else {
        setLearningOutcomes(response.data.learning_outcomes || []); // Ensure it's an array
        setShowMcqOutcomes(true);
      }
    } catch (error) {
      console.error("Error generating outcomes:", error);
      alert(
        error.response?.data?.error || "Failed to generate learning outcomes."
      );
    } finally {
      setLoadingAction(null);
    }
  };

  const handleGenerateQuestions = async (mode, isCode, targetFilter) => {
    // <-- MODIFIED: Added targetFilter
    const outcomes = isCode ? codeLearningOutcomes : learningOutcomes;
    if (!Array.isArray(outcomes) || outcomes.length === 0)
      return alert("Please generate valid learning outcomes first.");
    const unitNameForGeneration = selectedUnit
      ? selectedUnit.unit_name
      : newUnitName;
    if (!unitNameForGeneration.trim())
      return alert("Please enter or select a unit name.");
    if (!selectedTopic) return alert("Please select a topic first.");

    const action = `generate-questions-${mode}-${isCode}`;
    setLoadingAction(action);
    const payload = {
      subjectName: selectedSubjectName,
      topicName: selectedTopic.topic_name,
      unitName: unitNameForGeneration,
      toughness,
      readingMaterial,
      learningOutcomes: outcomes,
    };
    const endpoint = `/generate-${mode}${isCode ? "-code" : ""}`;

    try {
      await axios.post(`${API_BASE_URL}${endpoint}`, payload);
      alert(
        `Successfully generated questions for unit: ${unitNameForGeneration}`
      ); // <-- MODIFIED: Removed the first redundant fetchTopicsForSubject // Find the updated topic and the newly created/updated unit // Need to refetch topics because the original selectedTopic might not have the new unit yet
      const topicsResponse = await axios.get(
        `${API_BASE_URL}/subjects/${selectedSubjectName}/topics`
      );
      const updatedTopicData = topicsResponse.data.find(
        (t) => t._id === selectedTopic._id
      );

      if (updatedTopicData) {
        setSelectedTopic(updatedTopicData); // Update selectedTopic with fresh data including units
        const justCreatedOrUpdatedUnit = updatedTopicData.units?.find(
          (u) => u.unit_name === unitNameForGeneration
        );

        if (justCreatedOrUpdatedUnit) {
          // --- MODIFIED BLOCK START ---
          // Don't call handleUnitSelect, as it resets the filter to "all".
          // Instead, set the unit, filter, and fetch details manually.
          setSelectedUnit(justCreatedOrUpdatedUnit);
          if (targetFilter) {
            setFilter(targetFilter); // Set the new dynamic filter
          } else {
            setFilter("all"); // Fallback
          }
          // Fetch the new unit's details
          fetchUnitDetails(
            selectedSubjectName,
            updatedTopicData.topic_name,
            justCreatedOrUpdatedUnit.unit_name
          );
          // --- MODIFIED BLOCK END ---
        } else {
          // If unit wasn't found (edge case?), just clear outcomes
          setLearningOutcomes([]);
          setCodeLearningOutcomes([]);
        }
      } else {
        // If topic wasn't found (edge case?), just clear outcomes
        setLearningOutcomes([]);
        setCodeLearningOutcomes([]);
      }
    } catch (error) {
      console.error("Error generating questions:", error);
      alert(error.response?.data?.error || "Failed to generate questions.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleGenerateVariants = async (isCode = false, targetFilter) => {
    // <-- MODIFIED: Added targetFilter
    if (!selectedUnit)
      return alert("Please select an existing unit to generate variants for.");
    if (numVariants < 1 || !Number.isInteger(Number(numVariants)))
      return alert("Number of variants must be a positive integer.");
    if (!selectedTopic) return alert("Please select a topic first.");

    setLoadingAction("generate-variants");
    const endpoint = isCode
      ? "/unit/generate-code-variants"
      : "/unit/generate-variants";
    const payload = {
      subjectName: selectedSubjectName,
      topicName: selectedTopic.topic_name,
      unitName: selectedUnit.unit_name,
      numVariants: parseInt(numVariants, 10),
    };

    try {
      await axios.post(`${API_BASE_URL}${endpoint}`, payload);
      alert(
        `Successfully generated ${numVariants} ${
          isCode ? "code" : "standard"
        } variants.`
      ); // --- MODIFIED: ADDED THIS BLOCK ---

      if (targetFilter) {
        setFilter(targetFilter);
      } // --- END OF MODIFIED BLOCK --- // Refetch unit details to show new variants
      fetchUnitDetails(
        selectedSubjectName,
        selectedTopic.topic_name,
        selectedUnit.unit_name
      ); // <-- This is line 339 where the stray '_a' was
    } catch (error) {
      console.error("Error generating variants:", error);
      alert(error.response?.data?.error || "Failed to generate variants.");
    } finally {
      setLoadingAction(null);
    }
  };
  const handleDeleteMcq = async (questionId) => {
    if (window.confirm("Are you sure? This action is permanent.") === false)
      return;
    if (!selectedUnit || !selectedTopic) return; // Need unit and topic context

    setLoadingAction(`delete-mcq-${questionId}`);
    try {
      await axios.delete(`${API_BASE_URL}/unit/mcq`, {
        data: {
          subjectName: selectedSubjectName,
          topicName: selectedTopic.topic_name,
          unitName: selectedUnit.unit_name,
          questionId,
        },
      });
      // Refetch unit details to reflect deletion
      fetchUnitDetails(
        selectedSubjectName,
        selectedTopic.topic_name,
        selectedUnit.unit_name
      );
    } catch (error) {
      console.error("Error deleting MCQ:", error);
      alert(error.response?.data?.error || "Failed to delete MCQ.");
    } finally {
      setLoadingAction(null);
    }
  };

  // const handleUpdateMcq = async (e) => {
  //     e.preventDefault();
  //     if (!editingMcq || !selectedUnit || !selectedTopic) return; // Need context

  //     setLoadingAction("update-mcq");
  //     try {
  //         await axios.put(`${API_BASE_URL}/unit/mcq`, {
  //             subjectName: selectedSubjectName,
  //             topicName: selectedTopic.topic_name,
  //             unitName: selectedUnit.unit_name,
  //             updatedMcq: editingMcq,
  //         });
  //         setEditingMcq(null); // Close modal on success
  //          // Refetch unit details to reflect update
  //         fetchUnitDetails(
  //             selectedSubjectName,
  //             selectedTopic.topic_name,
  //             selectedUnit.unit_name
  //         );
  //     } catch (error) {
  //         console.error("Error updating MCQ:", error);
  //          alert(error.response?.data?.error || "Failed to update MCQ.");
  //     } finally {
  //         setLoadingAction(null);
  //     }
  // };

  // App.jsx - CORRECTED VERSION
  // App.jsx

  // Make sure API_BASE_URL, setLoadingAction, setEditingMcq,
  // selectedSubjectName, selectedTopic, selectedUnit,
  // and fetchUnitDetails are defined and accessible in this scope.

  const handleUpdateMcq = async (updatedMcqData) => {
    console.log("App.jsx received updated MCQ data:", updatedMcqData); // Log received data

    // Set loading state to indicate an update is in progress
    setLoadingAction("update-mcq");

    try {
      // --- Get Current Context Identifiers from State ---
      // Ensure that a subject, topic, and unit are actually selected before proceeding.
      if (
        !selectedSubjectName ||
        !selectedTopic?.topic_name ||
        !selectedUnit?.unit_name
      ) {
        console.error(
          "❌ Cannot update MCQ: Missing subject, topic, or unit context."
        );
        alert(
          "Error: Could not determine the current subject, topic, or unit. Please ensure one is selected."
        );
        setLoadingAction(null); // Clear loading state as we are stopping early
        return; // Stop the function execution
      }

      const subjectName = selectedSubjectName;
      const topicName = selectedTopic.topic_name;
      const unitName = selectedUnit.unit_name;
      // --- End Getting Identifiers ---

      // --- Make API Call ---
      // Send the PUT request to the backend endpoint.
      await axios.put(`${API_BASE_URL}/unit/mcq`, {
        subjectName: subjectName, // Pass the current subject name
        topicName: topicName, // Pass the current topic name
        unitName: unitName, // Pass the current unit name
        updatedMcq: updatedMcqData, // Pass the modified MCQ object from the modal
      });

      // --- Handle Success ---
      console.log("✅ MCQ Update successful");
      // Optionally show a success message to the user (e.g., using a toast library)
      // alert("MCQ updated successfully!");

      // Refetch the unit details to update the UI with the saved changes.
      fetchUnitDetails(subjectName, topicName, unitName);
    } catch (error) {
      // --- Handle Error ---
      console.error(
        "❌ MCQ Update failed:",
        error.response?.data || error.message
      );
      // Show a user-friendly error message
      alert(
        `Error updating MCQ: ${
          error.response?.data?.error ||
          "An unexpected error occurred. Please check the console."
        }`
      );
    } finally {
      // --- Cleanup ---
      // This block executes whether the try block succeeded or failed.
      setLoadingAction(null); // Always clear the loading state
      setEditingMcq(null); // Always close the edit modal
    }
  };

  const handleDeleteByFilter = async () => {
    if (filter === "all" || !selectedUnit || !selectedTopic) return;
    if (
      window.prompt(
        `This will permanently delete all '${filter}' MCQs in this unit. Type DELETE to confirm.`
      ) !== "DELETE"
    )
      return;
    setLoadingAction("delete-by-filter");
    try {
      await axios.delete(`${API_BASE_URL}/unit/mcqs-by-filter`, {
        data: {
          subjectName: selectedSubjectName,
          topicName: selectedTopic.topic_name,
          unitName: selectedUnit.unit_name,
          filter: filter,
        },
      });
      // Refetch unit details after deletion
      fetchUnitDetails(
        selectedSubjectName,
        selectedTopic.topic_name,
        selectedUnit.unit_name
      );
    } catch (error) {
      console.error("Error deleting by filter:", error);
      alert(error.response?.data?.error || "Failed to delete filtered MCQs.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDeleteUnit = async () => {
    if (!selectedUnit || !selectedTopic) return;
    if (
      window.confirm(`Permanently delete unit "${selectedUnit.unit_name}"?`) ===
      false
    )
      return;
    setLoadingAction("delete-unit");
    try {
      await axios.delete(`${API_BASE_URL}/unit`, {
        data: {
          subjectName: selectedSubjectName,
          topicName: selectedTopic.topic_name,
          unitName: selectedUnit.unit_name,
        },
      });
      // Clear selections related to the deleted unit
      setUnitData(null);
      setSelectedUnit(null);
      setFilteredMcqs([]);
      // Refresh topics list to remove the unit
      await fetchTopicsForSubject(selectedSubjectName);
    } catch (error) {
      console.error("Error deleting unit:", error);
      alert(error.response?.data?.error || "Failed to delete unit.");
    } finally {
      setLoadingAction(null);
    }
  };

  // Fetch subjects on initial mount
  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  // Effect to filter MCQs when filter or unitData changes
  useEffect(() => {
    if (!unitData || !unitData.mcqs || !Array.isArray(unitData.mcqs)) {
      setFilteredMcqs([]);
      return;
    }
    let mcqs = unitData.mcqs;
    const baseMcqs = mcqs.filter((mcq) => mcq.is_base);
    const getBaseQuestion = (baseId) =>
      baseMcqs.find((mcq) => mcq.question_id === baseId);

    // --- FILTER LOGIC ---
    switch (filter) {
      case "practice-base-all":
        mcqs = mcqs.filter((mcq) => mcq.mode === "practice" && mcq.is_base);
        break;
      case "practice-variants-all":
        mcqs = mcqs.filter((mcq) => mcq.mode === "practice" && !mcq.is_base);
        break;
      case "practice-all":
        mcqs = mcqs.filter((mcq) => mcq.mode === "practice");
        break;
      case "exam":
        // Assuming 'exam' means all exam questions (base + variants if any exist)
        mcqs = mcqs.filter((mcq) => mcq.mode === "exam");
        break;
      case "practice-base":
        mcqs = mcqs.filter(
          (mcq) => mcq.mode === "practice" && mcq.is_base && !mcq.isCode
        );
        break;
      case "practice-variants":
        mcqs = mcqs.filter(
          (mcq) => mcq.mode === "practice" && !mcq.is_base && !mcq.isCode
        );
        break;
      case "code-base":
        mcqs = mcqs.filter(
          (mcq) => mcq.mode === "practice" && mcq.is_base && mcq.isCode
        );
        break;
      case "code-variants":
        mcqs = mcqs.filter(
          (mcq) => mcq.mode === "practice" && !mcq.is_base && mcq.isCode
        );
        break;
      case "exam-mcq":
        mcqs = mcqs.filter((mcq) => mcq.mode === "exam" && !mcq.isCode);
        break;
      case "exam-code":
        mcqs = mcqs.filter((mcq) => mcq.mode === "exam" && mcq.isCode);
        break;
      case "all":
      default:
        // No filtering needed for 'all'
        break;
    }
    // --- END FILTER LOGIC ---

    const processedMcqs = mcqs.map((mcq) => {
      if (!mcq.is_base && mcq.base_question_id) {
        const baseQuestion = getBaseQuestion(mcq.base_question_id);
        return {
          ...mcq,
          // Safely access content
          base_question_content:
            baseQuestion?.question?.content || "Base question not found",
        };
      }
      return mcq;
    });
    setFilteredMcqs(processedMcqs);
  }, [filter, unitData]);

  return (
    <div className="h-screen bg-gray-100 font-sans flex flex-col md:flex-row overflow-hidden">
      {/* --- Mobile Toggle Buttons Header --- */}
      <div className="p-2 border-b flex justify-between items-center md:hidden bg-white shadow-sm">
        <button
          onClick={toggleLeftPane}
          className="px-3 py-1 bg-gray-200 rounded text-sm font-medium hover:bg-gray-300"
        >
          {isLeftPaneVisible ? "Hide Nav" : "Show Nav"}
        </button>
        <span className="text-sm font-semibold text-gray-600 truncate px-2">
          {selectedUnit?.unit_name ||
            selectedTopic?.topic_name ||
            selectedSubjectName ||
            "Content Manager"}
        </span>
        <button
          onClick={toggleRightPane}
          className="px-3 py-1 bg-gray-200 rounded text-sm font-medium hover:bg-gray-300"
        >
          {isRightPaneVisible ? "Hide Info" : "Show Info"}
        </button>
      </div>
      {/* --- End Mobile Header --- */}

      {/* --- Main Content Area (Desktop: Allotment, Mobile: Flex) --- */}
      <div className="flex-grow hidden md:flex">
        {" "}
        {/* Container for Allotment on medium+ screens */}
        <Allotment>
          <Allotment.Pane
            minSize={250} // Min width for left pane
            preferredSize={450} // Initial width
            visible={isLeftPaneVisible}
          >
            <div className="h-full overflow-auto border-r border-gray-200 bg-gray-50">
              <LeftPane
                subjects={subjects}
                topics={topics}
                selectedSubjectName={selectedSubjectName}
                selectedTopic={selectedTopic}
                selectedUnit={selectedUnit}
                handleSubjectSelect={handleSubjectSelect}
                handleTopicSelect={handleTopicSelect}
                handleUnitSelect={handleUnitSelect}
                newSubjectName={newSubjectName}
                setNewSubjectName={setNewSubjectName}
                handleCreateSubject={handleCreateSubject}
                newTopicName={newTopicName}
                setNewTopicName={setNewTopicName}
                handleCreateTopic={handleCreateTopic}
                newUnitName={newUnitName}
                setNewUnitName={setNewUnitName}
                toughness={toughness}
                setToughness={setToughness}
                readingMaterial={readingMaterial}
                setReadingMaterial={setReadingMaterial}
                handleGenerateOutcomes={handleGenerateOutcomes}
                handleDeleteSubject={handleDeleteSubject}
                handleDeleteTopic={handleDeleteTopic}
                loadingAction={loadingAction}
              />
            </div>
          </Allotment.Pane>

          <Allotment.Pane minSize={300}>
            {" "}
            {/* Middle pane takes remaining space */}
            <div className="h-full overflow-auto bg-slate-100">
              <MiddlePane
                selectedTopic={selectedTopic}
                selectedTopicId={selectedTopic?._id}
                selectedSubjectName={selectedSubjectName}
                learningOutcomes={learningOutcomes}
                codeLearningOutcomes={codeLearningOutcomes}
                showMcqOutcomes={showMcqOutcomes}
                setShowMcqOutcomes={setShowMcqOutcomes}
                showCodeOutcomes={showCodeOutcomes}
                setShowCodeOutcomes={setShowCodeOutcomes}
                handleRemoveOutcome={handleRemoveOutcome}
                handleGenerateQuestions={handleGenerateQuestions}
                unitData={unitData}
                filteredMcqs={filteredMcqs}
                filter={filter}
                setFilter={setFilter}
                handleDeleteUnit={handleDeleteUnit}
                handleDeleteByFilter={handleDeleteByFilter}
                numVariants={numVariants}
                setNumVariants={setNumVariants}
                handleGenerateVariants={handleGenerateVariants}
                setEditingMcq={setEditingMcq}
                handleDeleteMcq={handleDeleteMcq}
                loadingAction={loadingAction}
              />
            </div>
          </Allotment.Pane>

          <Allotment.Pane
            minSize={200} // Min width for right pane
            preferredSize={300} // Initial width
            visible={isRightPaneVisible}
          >
            <div className="h-full overflow-auto border-l border-gray-200 bg-slate-50">
              <RightPane filteredMcqs={filteredMcqs} unitData={unitData} />
            </div>
          </Allotment.Pane>
        </Allotment>
      </div>
      {/* --- End Desktop Allotment View --- */}

      {/* --- Mobile View (Show one pane at a time based on visibility state) --- */}
      <div className="flex-grow overflow-auto md:hidden">
        {/* Decide which pane to show on mobile */}
        {isLeftPaneVisible ? (
          <LeftPane
            subjects={subjects}
            topics={topics}
            selectedSubjectName={selectedSubjectName}
            selectedTopic={selectedTopic}
            selectedUnit={selectedUnit}
            handleSubjectSelect={handleSubjectSelect}
            handleTopicSelect={handleTopicSelect}
            handleUnitSelect={handleUnitSelect}
            newSubjectName={newSubjectName}
            setNewSubjectName={setNewSubjectName}
            handleCreateSubject={handleCreateSubject}
            newTopicName={newTopicName}
            setNewTopicName={setNewTopicName}
            handleCreateTopic={handleCreateTopic}
            newUnitName={newUnitName}
            setNewUnitName={setNewUnitName}
            toughness={toughness}
            setToughness={setToughness}
            readingMaterial={readingMaterial}
            setReadingMaterial={setReadingMaterial}
            handleGenerateOutcomes={handleGenerateOutcomes}
            handleDeleteSubject={handleDeleteSubject}
            handleDeleteTopic={handleDeleteTopic}
            loadingAction={loadingAction}
          />
        ) : isRightPaneVisible ? (
          <RightPane filteredMcqs={filteredMcqs} unitData={unitData} />
        ) : (
          <MiddlePane // Default to MiddlePane if others are hidden
            selectedTopic={selectedTopic}
            selectedTopicId={selectedTopic?._id}
            selectedSubjectName={selectedSubjectName}
            learningOutcomes={learningOutcomes}
            codeLearningOutcomes={codeLearningOutcomes}
            showMcqOutcomes={showMcqOutcomes}
            setShowMcqOutcomes={setShowMcqOutcomes}
            showCodeOutcomes={showCodeOutcomes}
            setShowCodeOutcomes={setShowCodeOutcomes}
            handleRemoveOutcome={handleRemoveOutcome}
            handleGenerateQuestions={handleGenerateQuestions}
            unitData={unitData}
            filteredMcqs={filteredMcqs}
            filter={filter}
            setFilter={setFilter}
            handleDeleteUnit={handleDeleteUnit}
            handleDeleteByFilter={handleDeleteByFilter}
            numVariants={numVariants}
            setNumVariants={setNumVariants}
            handleGenerateVariants={handleGenerateVariants}
            setEditingMcq={setEditingMcq}
            handleDeleteMcq={handleDeleteMcq}
            loadingAction={loadingAction}
          />
        )}
      </div>
      {/* --- END Mobile View --- */}

      {/* Edit Modal is outside the main layout */}
      <EditMcqModal
        editingMcq={editingMcq}
        setEditingMcq={setEditingMcq}
        handleUpdateMcq={handleUpdateMcq}
        loadingAction={loadingAction}
      />
    </div>
  );
}

export default App;
