# Exploratory vector simulation pilot
Seed 20261214; 1,000 repetitions per scenario, 30 studies each, six randomly flagged; true mean .3. SE log-uniform .08–.45. Effects normal around .3 with between-study SD tau and independent sampling SD SE, plus shift for flagged studies. Proxy clip(.2 + signal*flag + N(0,.2),0,1). Scenarios (shift,tau,signal): (0,.2,0),(.4,.2,.65),(.8,.2,.65),(.4,.2,.15),(.4,.6,.65). Wald p, reference power .3 at alpha .05. Standardize coordinates using within-replicate population SD. Mahalanobis metric inverse of .8 correlation + .2 identity. Hybrid score hypot(abs DL residual / sqrt(SE²+DL tau²), positive part of standardized proxy), where residual is observed effect minus DL pooled mean. No tuning. Compare AUC against flagged labels and Spearman against absolute leave-one-out DL mean changes.
|Method|Negative control AUC|Moderate|Large|Noisy|High heterogeneity|
|---|---:|---:|---:|---:|---:|
|Conventional residual|.499|.655|.862|.653|.538|
|Effect distance|.500|.650|.856|.649|.537|
|Proxy alone|.502|.989|.989|.700|.989|
|Euclidean 3D|.502|.818|.885|.608|.797|
|Euclidean 5D|.496|.751|.822|.578|.730|
|Mahalanobis 5D|.499|.744|.777|.576|.732|
|Hybrid|.500|.941|.981|.726|.909|

Mean influence Spearman conventional residual: .927,.950,.976,.949,.991; hybrid .687,.762,.884,.721,.735. This is exploratory, not a validated rubric, certainty measure, bias correction, or clinical result. Proxy directly depends on labels. No held-out tuning or independent replication; investigate varied bias directions and proxy reliability in subsequent simulations. Full Python script and JSON generated locally; this repository entry is a rounded results summary.