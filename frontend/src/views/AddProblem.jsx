"use client";

import { Fragment, useState, useEffect } from "react";
import { FilePlusIcon, PlusIcon, TrashIcon } from "lucide-react";
import PageLayout from "../components/PageLayout";
import Spinner from "../components/Spinner";
import { problemApi } from "../api/problems";
import { useIsAdmin } from "../hooks/useIsAdmin";
import toast from "react-hot-toast";
import { useRouter, useSearchParams } from "next/navigation";

const CODE = "font-mono";

// `half` fields sit two to a row on wide screens; `rows` makes the field multi-line
const SECTIONS = [
  {
    title: "Basics",
    fields: [
      { name: "id", label: "Problem ID", placeholder: "two-sum (must be unique)", required: true, half: true },
      { name: "title", label: "Title", placeholder: "Two Sum", required: true, half: true },
      { name: "difficulty", label: "Difficulty", options: ["Easy", "Medium", "Hard"], half: true },
      { name: "category", label: "Category", placeholder: "Array • DP", required: true, half: true },
    ],
  },
  {
    title: "Question",
    fields: [
      { name: "descriptionText", label: "Description", rows: 5, required: true },
      { name: "notes", label: "Notes", hint: "One per line", rows: 3 },
      { name: "constraints", label: "Constraints", hint: "One per line", rows: 3, style: CODE },
    ],
  },
  {
    title: "Starter Code",
    fields: [
      { name: "pyCode", label: "Python", rows: 8, style: CODE },
      { name: "javaCode", label: "Java", rows: 8, style: CODE },
      { name: "cppCode", label: "C++", rows: 8, style: CODE },
    ],
  },
  {
    title: "Expected Output",
    fields: [
      { name: "pyOutput", label: "Python", rows: 3, style: CODE },
      { name: "javaOutput", label: "Java", rows: 3, style: CODE },
      { name: "cppOutput", label: "C++", rows: 3, style: CODE },
    ],
  },
];

const EMPTY_EXAMPLE = { input: "", output: "", explanation: "" };

function AddProblem() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const { isAdmin, isLoading: isCheckingAdmin } = useIsAdmin();
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    id: "",
    title: "",
    difficulty: "Easy",
    category: "",
    descriptionText: "",
    notes: "",
    examples: [EMPTY_EXAMPLE],
    constraints: "",
    pyCode: "",
    javaCode: "",
    cppCode: "",
    pyOutput: "",
    javaOutput: "",
    cppOutput: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const setExamples = (examples) => setForm({ ...form, examples });

  const changeExample = (index, field, value) =>
    setExamples(form.examples.map((ex, i) => (i === index ? { ...ex, [field]: value } : ex)));

  // Load problem data for editing
  useEffect(() => {
    if (editId) {
      setIsEditing(true);
      setIsLoading(true);
      problemApi.getProblemById(editId)
        .then(data => {
          const problem = data.problem;
          setForm({
            id: problem.id,
            title: problem.title,
            difficulty: problem.difficulty,
            category: problem.category,
            descriptionText: problem.description.text,
            notes: problem.description.notes.join('\n'),
            examples: problem.examples.map(({ input, output, explanation }) => ({
              input: input || '',
              output: output || '',
              explanation: explanation || '',
            })),
            constraints: problem.constraints.join('\n'),
            pyCode: problem.starterCode.python || '',
            javaCode: problem.starterCode.java || '',
            cppCode: problem.starterCode.cpp || '',
            pyOutput: problem.expectedOutput.python || '',
            javaOutput: problem.expectedOutput.java || '',
            cppOutput: problem.expectedOutput.cpp || '',
          });
        })
        .catch(() => toast.error('Failed to load problem'))
        .finally(() => setIsLoading(false));
    }
  }, [editId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const newProblem = {
        id: form.id,
        title: form.title,
        difficulty: form.difficulty,
        category: form.category,
        description: {
          text: form.descriptionText,
          notes: form.notes.split("\n").filter(Boolean),
        },
        examples: form.examples.filter((ex) => ex.input.trim() || ex.output.trim()),
        constraints: form.constraints.split("\n").filter(Boolean),
        starterCode: {
          python: form.pyCode,
          java: form.javaCode,
          cpp: form.cppCode,
        },
        expectedOutput: {
          python: form.pyOutput,
          java: form.javaOutput,
          cpp: form.cppOutput,
        },
      };

      if (isEditing) {
        await problemApi.updateProblem(editId, newProblem);
        toast.success("Problem updated successfully!");
      } else {
        await problemApi.createProblem(newProblem);
        toast.success("Problem created successfully!");
      }
      router.push("/problems");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save the problem");
    } finally {
      setIsLoading(false);
    }
  };

  const renderField = ({ name, label, hint, placeholder, required, options, rows, style = "", half }) => {
    const props = {
      id: name,
      name,
      required,
      placeholder,
      value: form[name],
      onChange: handleChange,
      className: `ui-input ${style}`,
    };

    return (
      <div key={name} className={half ? "" : "md:col-span-2"}>
        <label htmlFor={name} className="ui-label mb-2">
          {label}
          {required && <span className="text-error"> *</span>}
        </label>
        {options ? (
          <select {...props}>
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        ) : rows ? (
          <textarea {...props} rows={rows} />
        ) : (
          <input {...props} />
        )}
        {hint && <p className="text-xs text-black/50 mt-1.5">{hint}</p>}
      </div>
    );
  };

  const renderExamples = () => (
    <section className="ui-card p-6">
      <h2 className="ui-card-title mb-5">Examples</h2>
      <div className="space-y-5">
        {form.examples.map((example, index) => (
          <div key={index} className="border border-black/10 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="ui-label">Example {index + 1}</h3>
              <button
                type="button"
                onClick={() => setExamples(form.examples.filter((_, i) => i !== index))}
                aria-label={`Remove example ${index + 1}`}
                className="p-2 rounded-lg text-error hover:bg-error/10 transition-colors"
              >
                <TrashIcon className="size-4" />
              </button>
            </div>
            {[
              ["input", "Input"],
              ["output", "Output"],
              ["explanation", "Explanation (optional)"],
            ].map(([field, label]) => (
              <div key={field}>
                <label htmlFor={`example-${index}-${field}`} className="ui-label mb-2">
                  {label}
                </label>
                <textarea
                  id={`example-${index}-${field}`}
                  rows={2}
                  value={example[field]}
                  onChange={(e) => changeExample(index, field, e.target.value)}
                  className={`ui-input ${CODE}`}
                />
              </div>
            ))}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setExamples([...form.examples, EMPTY_EXAMPLE])}
          className="ui-btn ui-btn-outline"
        >
          <PlusIcon className="size-4" />
          Add example
        </button>
      </div>
    </section>
  );

  if (!isAdmin) {
    return (
      <PageLayout>
        <div className="py-16 text-center">
          {isCheckingAdmin ? (
            <Spinner />
          ) : (
            <>
              <h1 className="text-2xl font-light text-primary mb-3">Admins only</h1>
              <p className="text-black/60 font-light">
                To use your own problem in an interview, choose &quot;Generate Custom&quot; when you create a session.
              </p>
            </>
          )}
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      icon={<FilePlusIcon className="size-6" />}
      title={isEditing ? "Edit Problem" : "Add New Problem"}
      subtitle="Fill in the question, starter code and the output each solution should print"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {SECTIONS.map((section) => (
          <Fragment key={section.title}>
            <section className="ui-card p-6">
              <h2 className="ui-card-title mb-5">{section.title}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{section.fields.map(renderField)}</div>
            </section>
            {section.title === "Question" && renderExamples()}
          </Fragment>
        ))}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.push("/problems")} className="ui-btn ui-btn-outline">
            Cancel
          </button>
          <button className="ui-btn ui-btn-primary" disabled={isLoading}>
            {isLoading ? "Loading..." : isEditing ? "Update Problem" : "Save Problem"}
          </button>
        </div>
      </form>
    </PageLayout>
  );
}

export default AddProblem;
