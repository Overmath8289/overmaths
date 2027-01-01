
import { supabase } from "../supabaseClient";

const API_URL = "https://overmaths.onrender.com";

export async function getMissedQuestions() {
  const { data, error } = await supabase
    .from("ai_missed_questions")
    .select("*")
    .neq("status", "cleared")
    .order("last_missed_at", { ascending: false });

  if (error) {
    console.error("Error fetching missed questions:", error);
    throw error;
  }

  return data || [];
}

export async function getOriginalQuestion(questionId) {
  if (!questionId) {
    throw new Error("Question ID is missing.");
  }

  // Retrieve the current Supabase login session.
  const {
    data: sessionData,
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw sessionError;
  }

  const token = sessionData?.session?.access_token;

  if (!token) {
    throw new Error("Your login session has expired. Please sign in again.");
  }

  // Send the authentication token to the Flask backend.
  const response = await fetch(
    `${API_URL}/api/questions/${encodeURIComponent(questionId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Your login session has expired. Please sign in again.");
    }

    if (response.status === 403) {
      throw new Error(
        data?.error || "You do not have access to this question."
      );
    }

    if (response.status === 404) {
      throw new Error("The original question could not be found.");
    }

    throw new Error(
      data?.error || "Unable to retrieve the original question. Please try again."
    );
  }

  if (!data?.question) {
    throw new Error("The original question data is unavailable.");
  }

  return data.question;
}
export async function updateMissedQuestionStatus(id, status) {
  const { data, error } = await supabase
    .from("ai_missed_questions")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating missed question:", error);
    throw error;
  }

  return data;
}

export async function clearMissedQuestions() {
  const { data, error } = await supabase
    .from("ai_missed_questions")
    .update({
      status: "cleared",
      updated_at: new Date().toISOString(),
    })
    .neq("status", "cleared")
    .select("id");

  if (error) {
    console.error("Error clearing missed questions:", error);
    throw error;
  }

  return data || [];
}
