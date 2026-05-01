# UPI Fraud Detection Academic Flowchart

```mermaid
flowchart TD
    A["User / Analyst"] --> B["Frontend Interface<br/>React + TypeScript"]
    B --> C["Transaction Input / Simulation Request"]
    C --> D["FastAPI Backend"]

    D --> E["Request Validation<br/>Pydantic Schema"]
    E --> F["Fraud Model Service"]

    F --> G["Load Serialized Artifacts"]
    G --> G1["XGBoost Model"]
    G --> G2["Sender Behavior Lookup"]
    G --> G3["Recipient Behavior Lookup"]
    G --> G4["Graph Lookup Table"]
    G --> G5["Threshold Configuration"]

    F --> H["Feature Engineering Pipeline"]
    H --> H1["Transaction Features<br/>amount-balance ratio<br/>balance drop<br/>deviation"]
    H --> H2["Behavioral Features<br/>sender count<br/>recipient diversity<br/>recipient count"]
    H --> H3["Graph Features<br/>out-degree<br/>in-degree<br/>PageRank<br/>clustering"]

    H1 --> I["Unified Feature Vector"]
    H2 --> I
    H3 --> I

    I --> J["XGBoost Inference Engine"]
    J --> K["Fraud Probability Score"]
    J --> L["Feature Contribution Analysis"]

    K --> M{"Probability >= Decision Threshold?"}
    M -->|Yes| N["Fraud Alert / Review Required"]
    M -->|No| O["Legitimate / Low Risk"]

    L --> P["Model Explanation"]
    P --> P1["Top Contributing Features"]
    P --> P2["Human-Readable Insights"]

    N --> Q["API Response"]
    O --> Q
    P1 --> Q
    P2 --> Q

    Q --> R["Frontend Result Display"]
    R --> R1["Fraud / Legit Verdict"]
    R --> R2["Probability Score"]
    R --> R3["Explanation Panel"]
    R --> R4["Decision Support for User"]
```

