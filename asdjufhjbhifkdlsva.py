""" 

graphs.py - Make graphs from a pandas DataFrame using matplotlib. 

""" 

import pandas as pd 

import matplotlib.pyplot as plt 

  

  

def _finish(fig, save_as=None): 

    """Tidy the layout, optionally save the graph, then show it.""" 

    fig.tight_layout() 

    if save_as: 

        fig.savefig(save_as, dpi=300) 

        print(f"Saved graph to {save_as}") 

    plt.show() 

  

  

def line_graph(df, x, y, title="Line Graph", save_as=None): 

    """Plot one column or a list of columns (y) against x as lines.""" 

    if isinstance(y, str): 

        y = [y] 

    fig, ax = plt.subplots(figsize=(8, 5)) 

    for col in y: 

        ax.plot(df[x], df[col], marker="o", label=col) 

    ax.set_title(title) 

    ax.set_xlabel(x) 

    ax.set_ylabel(", ".join(y)) 

    ax.legend() 

    ax.grid(True, linestyle="--", alpha=0.5) 

    _finish(fig, save_as) 

  

  

def bar_graph(df, x, y, title="Bar Graph", horizontal=False, save_as=None): 

    """Bar graph of column y for each value in column x.""" 

    fig, ax = plt.subplots(figsize=(8, 5)) 

    if horizontal: 

        ax.barh(df[x].astype(str), df[y], color="steelblue") 

        ax.set_xlabel(y) 

        ax.set_ylabel(x) 

    else: 

        ax.bar(df[x].astype(str), df[y], color="steelblue") 

        ax.set_xlabel(x) 

        ax.set_ylabel(y) 

        plt.setp(ax.get_xticklabels(), rotation=45, ha="right") 

    ax.set_title(title) 

    _finish(fig, save_as) 

  

  

def scatter_graph(df, x, y, colour_by=None, title="Scatter Graph", save_as=None): 

    """Scatter graph of y against x, optionally coloured by a category column.""" 

    fig, ax = plt.subplots(figsize=(8, 5)) 

    if colour_by: 

        for name, group in df.groupby(colour_by): 

            ax.scatter(group[x], group[y], label=str(name), alpha=0.7) 

        ax.legend(title=colour_by) 

    else: 

        ax.scatter(df[x], df[y], alpha=0.7) 

    ax.set_title(title) 

    ax.set_xlabel(x) 

    ax.set_ylabel(y) 

    ax.grid(True, linestyle="--", alpha=0.5) 

    _finish(fig, save_as) 

  

  

def histogram(df, column, bins=10, title="Histogram", save_as=None): 

    """Show how the values in one numeric column are spread out.""" 

    fig, ax = plt.subplots(figsize=(8, 5)) 

    ax.hist(df[column].dropna(), bins=bins, color="seagreen", edgecolor="black") 

    ax.set_title(title) 

    ax.set_xlabel(column) 

    ax.set_ylabel("Frequency") 

    _finish(fig, save_as) 

  

  

def box_plot(df, columns, title="Box Plot", save_as=None): 

    """Compare the spread of one or more numeric columns.""" 

    if isinstance(columns, str): 

        columns = [columns] 

    fig, ax = plt.subplots(figsize=(8, 5)) 

    ax.boxplot([df[c].dropna() for c in columns]) 

    ax.set_xticks(range(1, len(columns) + 1)) 

    ax.set_xticklabels(columns) 

    ax.set_title(title) 

    ax.set_ylabel("Value") 

    _finish(fig, save_as) 

  

  

def pie_chart(df, labels, values, title="Pie Chart", save_as=None): 

    """Pie chart showing each row's share of the total.""" 

    fig, ax = plt.subplots(figsize=(7, 7)) 

    ax.pie(df[values], labels=df[labels], autopct="%1.1f%%", startangle=90) 

    ax.axis("equal") 

    ax.set_title(title) 

    _finish(fig, save_as) 

  

  

def correlation_heatmap(df, title="Correlation Heatmap", save_as=None): 

    """Heatmap of how strongly the numeric columns are related.""" 

    corr = df.select_dtypes(include="number").corr() 

    fig, ax = plt.subplots(figsize=(7, 6)) 

    im = ax.imshow(corr, cmap="coolwarm", vmin=-1, vmax=1) 

    ax.set_xticks(range(len(corr.columns))) 

    ax.set_xticklabels(corr.columns, rotation=45, ha="right") 

    ax.set_yticks(range(len(corr.columns))) 

    ax.set_yticklabels(corr.columns) 

    for i in range(len(corr)): 

        for j in range(len(corr)): 

            ax.text(j, i, f"{corr.iloc[i, j]:.2f}", ha="center", va="center") 

    fig.colorbar(im, ax=ax) 

    ax.set_title(title) 

    _finish(fig, save_as) 

  

# --------------------------------------------------------------- 

# Example: run this file directly to see every graph type 

# --------------------------------------------------------------- 

if __name__ == "__main__": 

    # Replace this with your own data, for example: 

    # df = pd.read_csv("mydata.csv") 

    # df = pd.read_excel("mydata.xlsx") 

    df = pd.DataFrame({ 

        "Month": ["Jan", "Feb", "Mar", "Apr", "May", "Jun"], 

        "Sales": [120, 135, 150, 145, 170, 190], 

        "Costs": [80, 90, 95, 100, 110, 115], 

        "Region": ["North", "South", "North", "South", "North", "South"], 

    }) 

    df["Profit"] = df["Sales"] - df["Costs"] 

  

    print(df) 

  

    line_graph(df, "Month", ["Sales", "Costs"], title="Sales vs Costs") 

    bar_graph(df, "Month", "Profit", title="Profit per Month", 

              save_as="profit.png") 

    scatter_graph(df, "Costs", "Sales", colour_by="Region", 

                  title="Sales vs Costs by Region") 

    histogram(df, "Sales", bins=5, title="Spread of Sales") 

    box_plot(df, ["Sales", "Costs", "Profit"], title="Sales, Costs and Profit") 

    pie_chart(df, "Month", "Sales", title="Share of Sales by Month") 

    correlation_heatmap(df) 