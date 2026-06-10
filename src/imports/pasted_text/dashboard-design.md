---

## DOCUMENT INPUT EXPERIENCE

The document upload process must be extremely simple and beginner-friendly.

At the center of the dashboard, above the graph, include a large upload zone.

Design:

Large drag-and-drop card with dashed border.

Icon:
Stack of PDFs and documents.

Text:
"Drop PDFs, DOCX, XLSX, PPTX or lecture notes here"

Subtext:
"Or click to browse files"

Buttons:

Upload Files

Upload Folder

Import Academic Repository

After upload:

Display imported files as cards.

Example:

ML.pdf

Statistics.pdf

ResearchPaper.pdf

LinearAlgebra.docx

Each card displays:

File Type

Number of Pages

Concept Count

Summary Status

Cluster Assigned

Hovering over a file card should highlight its connected nodes inside the graph.

---

## KNOWLEDGE GRAPH DESIGN

The graph is the primary feature and should occupy approximately 70% of the dashboard width.

The graph should look like a living academic knowledge network rather than a technical network diagram.

Design inspiration:

* Obsidian Graph View
* Neo4j Bloom
* Research citation networks
* Interactive mind maps

Graph Background:

Dark space-like canvas.

Subtle grid.

Very faint constellation effect.

Glowing node connections.

Smooth animations.

---

## GRAPH NODE TYPES

DOCUMENT NODES

Shape:
Rounded rectangles

Examples:

ML.pdf

Statistics.pdf

ResearchPaper.pdf

Color:
Blue

Icon:
Document icon

Size:
Medium

---

CONCEPT NODES

Shape:
Circle

Examples:

Regression

Classification

Probability

Neural Networks

Color:
Green

Size:
Based on importance.

Highly referenced concepts become larger.

---

CLUSTER NODES

Shape:
Large glowing circles

Examples:

Machine Learning

Statistics

Mathematics

Research

Color:
Purple

Largest nodes in the graph.

These visually organize nearby concepts.

---

LEARNING PATH NODES

Shape:
Diamond

Examples:

Linear Algebra

Probability

Statistics

Machine Learning

Deep Learning

Color:
Orange

Connected with directional arrows.

---

## GRAPH CONNECTIONS

Different relationship types must have different visual styles.

Document → Concept

Thin blue connection

Example:

ML.pdf
→ Random Forest

---

Concept → Concept

Green connection

Example:

Probability
↔ Statistics

Regression
↔ Classification

---

Cluster → Concept

Purple connection

Example:

Machine Learning
↔ Neural Networks

---

Learning Path Connection

Orange directional arrow

Example:

Linear Algebra
→ Probability
→ Statistics
→ Machine Learning
→ Deep Learning

---

## GRAPH INTERACTIONS

Hover over a node:

Highlight all directly connected nodes.

Fade unrelated nodes.

Show mini tooltip:

Name

Type

Relationship Count

---

Click Document Node:

Open right-side panel.

Display:

Document Name

Summary

Cluster

Concepts

Related Documents

Open PDF Button

Open Summary Button

---

Click Concept Node:

Display:

Concept Description

Documents Containing Concept

Related Concepts

Importance Score

Prerequisite Concepts

Next Learning Concepts

---

Double Click Cluster Node:

Expand cluster.

Reveal all internal documents and concepts.

---

## GRAPH FILTERS

Top-right graph controls.

Toggle:

Show Documents

Show Concepts

Show Learning Paths

Show Clusters

Show Relationships

Show Similar Documents

---

Slider:

Relationship Strength

Weak ← → Strong

---

Search:

Search graph nodes instantly.

---

## DOCUMENT-TO-GRAPH CONNECTION

When user clicks a document:

ML.pdf

The graph automatically highlights:

Regression

Classification

Random Forest

Decision Trees

Machine Learning Cluster

Statistics.pdf

using glowing animations.

---

When user clicks a concept:

Neural Networks

The graph automatically highlights:

DeepLearning.pdf

Transformers.pdf

Machine Learning Cluster

Learning Path Connections

---

## SUMMARY SYSTEM

Each uploaded document automatically generates:

Original:

ML.pdf

Generated:

ML_summary.pdf

Summary card includes:

Overview

Key Concepts

Prerequisites

Related Topics

Related Documents

Learning Suggestions

Open Summary PDF Button

Download Summary Button

---

## AI ASSISTANT PANEL

Collapsible floating assistant.

Default state:

Small floating button in bottom-right corner.

Expanded state:

Modern chat panel.

Chat responses must visually show source tracking.

Example:

Answer:
"Random Forest is an ensemble learning technique..."

Sources Used:

ML.pdf (Page 12)

ResearchPaper.pdf (Page 5)

Statistics.pdf (Page 21)

Relevant Concepts:

Decision Trees

Bagging

Ensemble Learning

Graph Shortcut:
Clicking a source highlights its location in the knowledge graph.

This creates a seamless connection between the AI assistant and the graph visualization.
