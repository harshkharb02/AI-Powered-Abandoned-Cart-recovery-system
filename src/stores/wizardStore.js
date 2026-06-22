import { create } from "zustand";
import { persist } from "zustand/middleware";

const useWizardStore = create(
  persist(
    (set, get) => ({
      // State
      currentStep: 1,
      agentId: null,

      // Actions
      setCurrentStep: (step, agentId) => {
        set({ currentStep: step, agentId });
      },

      resetWizard: () => {
        set({ currentStep: 1, agentId: null });
      },

      // Get current step for specific agent
      getCurrentStep: (agentId) => {
        const state = get();
        if (state.agentId === agentId) {
          return state.currentStep;
        }
        return 1; // Default to step 1 for different agents
      },
    }),
    {
      name: "wizard-store", // unique name for localStorage key
      partialize: (state) => ({
        currentStep: state.currentStep,
        agentId: state.agentId,
      }),
    }
  )
);

export default useWizardStore;
