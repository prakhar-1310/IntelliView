// Every language that can be installed. All packages come from Ubuntu 26.04, the system in the sandbox.
//
// - packages: what apt-get installs
// - setup:    extra commands to run once after that, as root (optional)
// - version:  prints the installed version
// - compile:  turns `file` into a program (optional)
// - run:      starts the program
// - limitMemory: stops the program at 1.5 GB. Leave it out for languages that reserve far more
//   memory than they use, because they would not even start
// - sample:   shown on the admin page. It also has to run before a language is switched on

// .NET: no language data is installed, and its default way of writing code to memory breaks the file size limit
const DOTNET = "DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1 DOTNET_EnableWriteXorExecute=0 dotnet";
const GO = "CGO_ENABLED=0 GOTOOLCHAIN=local GOCACHE=/opt/go-cache go";

export const CATALOG = [
  {
    id: "python",
    name: "Python",
    packages: ["python3"],
    version: "python3 --version",
    file: "main.py",
    run: "python3 main.py",
    limitMemory: true,
    sample: 'print("Hello from Python")',
  },
  {
    id: "java",
    name: "Java",
    packages: ["openjdk-21-jdk-headless"],
    version: "javac -version",
    file: "Main.java",
    compile: "javac -J-XX:TieredStopAtLevel=1 -J-XX:+UseSerialGC -proc:none -encoding UTF-8 Main.java",
    run: "java -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -Xmx1g -Dstdout.encoding=UTF-8 Main",
    sample: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from Java");
    }
}`,
  },
  {
    id: "cpp",
    name: "C++",
    packages: ["g++"],
    // compiled in advance, because including all of C++ takes seconds every time
    setup: `mkdir -p /opt/pch
echo '#include <bits/stdc++.h>' > /opt/pch/all.h
g++ -std=c++20 /opt/pch/all.h`,
    version: "g++ -dumpfullversion",
    file: "main.cpp",
    compile: "g++ -std=c++20 -include /opt/pch/all.h -o main main.cpp",
    run: "./main",
    limitMemory: true,
    sample: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello from C++" << endl;
}`,
  },
  {
    id: "c",
    name: "C",
    packages: ["gcc", "libc6-dev"],
    version: "gcc -dumpfullversion",
    file: "main.c",
    compile: "gcc -std=gnu17 -o main main.c -lm",
    run: "./main",
    limitMemory: true,
    sample: `#include <stdio.h>

int main(void) {
    printf("Hello from C\\n");
}`,
  },
  {
    id: "javascript",
    name: "JavaScript",
    packages: ["nodejs"],
    version: "node --version",
    file: "main.js",
    run: "node main.js",
    sample: 'console.log("Hello from JavaScript");',
  },
  {
    id: "typescript",
    name: "TypeScript",
    packages: ["nodejs", "node-typescript"],
    version: "tsc --version",
    file: "main.ts",
    compile:
      "tsc --target es2022 --module commonjs --strict --skipLibCheck --typeRoots /usr/share/nodejs/@types --types node main.ts",
    run: "node main.js",
    sample: `const language: string = "TypeScript";
console.log(\`Hello from \${language}\`);`,
  },
  {
    id: "csharp",
    name: "C#",
    packages: ["dotnet-sdk-10.0"],
    // the compiler is called directly, because "dotnet run" is slow and wants to download packages
    setup: `mkdir -p /opt/csharp
ln -sfn "$(ls -d /usr/lib/dotnet/sdk/10.*/Roslyn/bincore | tail -n 1)" /opt/csharp/compiler
ls /usr/lib/dotnet/packs/Microsoft.NETCore.App.Ref/*/ref/net10.0/*.dll | sed 's/^/-r:/' > /opt/csharp/references.rsp
for name in System System.Collections.Generic System.IO System.Linq System.Threading.Tasks; do
  echo "global using $name;"
done > /opt/csharp/usings.cs
echo '{"runtimeOptions":{"framework":{"name":"Microsoft.NETCore.App","version":"10.0.0"}}}' > /opt/csharp/runtime.json`,
    version: `${DOTNET} --version`,
    file: "main.cs",
    compile: `${DOTNET} /opt/csharp/compiler/csc.dll -nologo -noconfig -out:main.dll @/opt/csharp/references.rsp /opt/csharp/usings.cs main.cs`,
    run: `${DOTNET} exec --runtimeconfig /opt/csharp/runtime.json main.dll`,
    sample: 'Console.WriteLine("Hello from C#");',
  },
  {
    id: "go",
    name: "Go",
    packages: ["golang-go"],
    // compiles Go's own library in advance, and lets every program use the result
    setup: `mkdir -p /opt/go-cache
HOME=/root ${GO} build std
chmod -R a+rwX /opt/go-cache`,
    version: "go version",
    file: "main.go",
    compile: `${GO} build -o main main.go`,
    run: "./main",
    sample: `package main

import "fmt"

func main() {
	fmt.Println("Hello from Go")
}`,
  },
  {
    id: "rust",
    name: "Rust",
    packages: ["rustc", "libc6-dev"],
    version: "rustc --version",
    file: "main.rs",
    compile: "rustc --edition 2021 -O -o main main.rs",
    run: "./main",
    limitMemory: true,
    sample: `fn main() {
    println!("Hello from Rust");
}`,
  },
  {
    id: "php",
    name: "PHP",
    packages: ["php-cli"],
    version: "php --version",
    file: "main.php",
    run: "php main.php",
    limitMemory: true,
    sample: `<?php
echo "Hello from PHP\\n";`,
  },
  {
    id: "ruby",
    name: "Ruby",
    packages: ["ruby"],
    version: "ruby --version",
    file: "main.rb",
    run: "ruby main.rb",
    limitMemory: true,
    sample: 'puts "Hello from Ruby"',
  },
  {
    id: "sql",
    name: "SQL (SQLite)",
    packages: ["sqlite3"],
    version: "sqlite3 --version",
    file: "main.sql",
    run: "sqlite3 -batch -bail -box :memory: '.read main.sql'",
    limitMemory: true,
    sample: `CREATE TABLE greetings (text TEXT);
INSERT INTO greetings VALUES ('Hello from SQL');
SELECT * FROM greetings;`,
  },
  {
    id: "r",
    name: "R",
    packages: ["r-base-core"],
    version: "Rscript --version",
    file: "main.R",
    run: "Rscript main.R",
    sample: 'cat("Hello from R\\n")',
  },
  {
    id: "perl",
    name: "Perl",
    packages: ["perl"],
    version: `perl -e 'printf "%vd", $^V'`,
    file: "main.pl",
    run: "perl main.pl",
    limitMemory: true,
    sample: 'print "Hello from Perl\\n";',
  },
  {
    id: "lua",
    name: "Lua",
    packages: ["lua5.4"],
    version: "lua5.4 -v",
    file: "main.lua",
    run: "lua5.4 main.lua",
    limitMemory: true,
    sample: 'print("Hello from Lua")',
  },
];

export const findLanguage = (id) => CATALOG.find((language) => language.id === id);
